package lk.skillora.support.ticket;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.messaging.simp.SimpMessageHeaderAccessor;
import org.springframework.messaging.simp.broker.AbstractBrokerMessageHandler;
import org.springframework.messaging.simp.broker.SimpleBrokerMessageHandler;
import org.springframework.messaging.support.MessageBuilder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.net.http.WebSocket;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CompletionStage;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.awaitility.Awaitility.await;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@TestPropertySource("/test-database.properties")
class TicketSocketTest {
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("COMPANY"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());
    private final UUID company = UUID.randomUUID();

    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketMessageService messages;
    @Autowired
    private TicketNotificationWorker notifications;
    @Autowired
    private TicketQueryService queries;
    @Autowired
    private TransactionTemplate transactions;
    @Autowired
    private JsonMapper json;
    @Autowired
    @Qualifier("simpleBrokerMessageHandler")
    private AbstractBrokerMessageHandler broker;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;

    private CreatedTicket ticket;
    private String topic;
    private WebSocket socket;
    private final LinkedBlockingQueue<String> frames = new LinkedBlockingQueue<>();

    @BeforeEach
    void setUp(@LocalServerPort int port) throws Exception {
        when(memberships.canRepresent(creator.accountId(), company)).thenReturn(true);
        for (var actor : List.of(creator, officer, manager)) {
            authenticate(actor, Instant.now().plusSeconds(120));
        }
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(creator, "create", new TicketCreate("Help", "Booking", category, company, List.of()));
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), category, manager.accountId(), category);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        topic = "/topic/support/tickets/" + ticket.id();
        openSocket(port);
    }

    private void openSocket(int port) throws Exception {
        socket = HttpClient.newHttpClient().newWebSocketBuilder().subprotocols("v12.stomp")
                .buildAsync(URI.create("ws://127.0.0.1:" + port + "/api/v1/support/ws"), new WebSocket.Listener() {
                    private final StringBuilder frame = new StringBuilder();

                    @Override
                    public CompletionStage<?> onText(WebSocket socket, CharSequence data, boolean last) {
                        frame.append(data);
                        if (last) {
                            frames.add(frame.toString());
                            frame.setLength(0);
                        }
                        socket.request(1);
                        return null;
                    }

                    @Override
                    public CompletionStage<?> onClose(WebSocket socket, int code, String reason) {
                        frames.add("CLOSED " + code);
                        return null;
                    }
                }).get(5, TimeUnit.SECONDS);
    }

    private void authenticate(TicketRequester actor, Instant expires) {
        String token = actor.accountId().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(token).claim("roles", actor.roles()).expiresAt(expires).build());
    }

    @AfterEach
    void cleanUp() {
        if (socket != null) {
            socket.abort();
        }
        jdbc.update("DELETE FROM message WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id IN (?, ?)",
                officer.accountId(), manager.accountId());
    }

    private void sendFrame(String frame) throws Exception {
        socket.sendText(frame + "\n\n\0", true).get(5, TimeUnit.SECONDS);
    }

    private String next() throws Exception {
        String frame = frames.poll(5, TimeUnit.SECONDS);
        assertThat(frame).isNotNull();
        return frame;
    }

    private void connect(TicketRequester actor) throws Exception {
        sendFrame("CONNECT\naccept-version:1.2\nhost:localhost\nAuthorization:Bearer " + actor.accountId());
        assertThat(next()).startsWith("CONNECTED\n");
    }

    private void subscribe(TicketRequester actor) throws Exception {
        connect(actor);
        sendFrame("SUBSCRIBE\nid:live\ndestination:" + topic);
        awaitSubscription(true);
    }

    private void awaitSubscription(boolean active) {
        // The simple broker does not issue subscription receipts. Wait for registration before sending.
        var headers = SimpMessageHeaderAccessor.create();
        headers.setDestination(topic);
        var probe = MessageBuilder.createMessage(new byte[0], headers.getMessageHeaders());
        var registry = ((SimpleBrokerMessageHandler) broker).getSubscriptionRegistry();
        await().atMost(5, TimeUnit.SECONDS).until(() -> !registry.findSubscriptions(probe).isEmpty() == active);
    }

    private MessageView send(TicketRequester actor, String key) {
        return messages.send(actor, ticket.id(), key, new SupportMessageCreate("Private reply", List.of(), false));
    }

    private JsonNode event() throws Exception {
        String frame = next();
        assertThat(frame).startsWith("MESSAGE\n").contains("destination:" + topic).doesNotContain("Private reply");
        return json.readTree(frame.substring(frame.indexOf("\n\n") + 2, frame.indexOf('\0')));
    }

    @Test
    void httpReplyReachesSubscriberAndKeepsAlertAndMessageReadsIndependent(@LocalServerPort int port)
            throws Exception {
        subscribe(creator);
        var http = HttpClient.newHttpClient();
        String root = "http://127.0.0.1:" + port + "/api/v1/support";
        String path = root + "/tickets/" + ticket.id();
        var reply = HttpRequest.newBuilder(URI.create(path + "/messages"))
                .header("Authorization", "Bearer " + officer.accountId())
                .header("Idempotency-Key", "reply")
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString("""
                        {"body":"Private reply"}
                        """)).build();
        var handler = HttpResponse.BodyHandlers.ofString();
        var receipt = http.send(reply, handler);
        assertThat(receipt.statusCode()).isEqualTo(201);
        String messageId = json.readTree(receipt.body()).get("id").asString();
        assertThat(event().get("messageId").asString()).isEqualTo(messageId);
        assertThat(http.send(reply, handler).body()).isEqualTo(receipt.body());

        var requester = HttpRequest.newBuilder().header("Authorization", "Bearer " + creator.accountId());
        var history = requester.uri(URI.create(path + "/messages?page=0&size=1")).build();
        var page = json.readTree(http.send(history, handler).body());
        assertThat(page.get("totalItems").asInt()).isOne();
        assertThat(page.get("items").get(0).get("id").asString()).isEqualTo(messageId);

        notifications.deliverPending();
        var inbox = requester.uri(URI.create(root + "/notifications")).build();
        var alerts = json.readTree(http.send(inbox, handler).body()).get("items").valueStream()
                .filter(item -> item.get("kind").asString().equals("MESSAGE")).toList();
        assertThat(alerts).hasSize(1);
        var alert = alerts.getFirst();
        assertThat(alert.get("ticketId").asString()).isEqualTo(ticket.id().toString());
        var summary = requester.uri(URI.create(path + "/conversation")).build();
        var readAlert = requester.uri(URI.create(root + "/notifications/" + alert.get("id").asString() + "/read"))
                .PUT(HttpRequest.BodyPublishers.noBody()).build();
        assertThat(http.send(readAlert, handler).statusCode()).isEqualTo(204);
        assertThat(json.readTree(http.send(summary, handler).body()).get("unreadCount").asInt()).isOne();
        var readMessage = requester.uri(URI.create(path + "/conversation/read"))
                .header("Content-Type", "application/json")
                .PUT(HttpRequest.BodyPublishers.ofString("{\"throughMessageId\":\"" + messageId + "\"}")).build();
        assertThat(http.send(readMessage, handler).statusCode()).isEqualTo(204);
        assertThat(json.readTree(http.send(summary, handler).body()).get("unreadCount").asInt()).isZero();

        when(memberships.canRepresent(creator.accountId(), company)).thenReturn(false);
        assertThat(http.send(history, handler).statusCode()).isEqualTo(404);
        assertThat(http.send(readAlert, handler).statusCode()).isEqualTo(404);
    }

    @Test
    void onlyNewCommittedMessagesPublishIdentifiers() throws Exception {
        subscribe(creator);
        transactions.executeWithoutResult(status -> {
            send(officer, "rollback");
            status.setRollbackOnly();
        });
        MessageView first = send(officer, "first");
        send(officer, "first");
        MessageView second = send(officer, "second");

        JsonNode event = event();
        assertThat(event.propertyNames()).containsExactlyInAnyOrder("eventId", "ticketId", "messageId");
        assertThat(event.get("ticketId").asString()).isEqualTo(ticket.id().toString());
        assertThat(event.get("messageId").asString()).isEqualTo(first.id().toString());
        JsonNode next = event();
        assertThat(next.get("messageId").asString()).isEqualTo(second.id().toString());
        assertThat(next.get("eventId")).isNotEqualTo(event.get("eventId"));
    }

    @Test
    void reconnectRestoresHistoryAndUnreadStateBeforeMoreLiveUpdates(@LocalServerPort int port) throws Exception {
        subscribe(creator);
        MessageView first = send(officer, "first");
        event();
        messages.markRead(creator, ticket.id(), first.id());
        socket.sendClose(WebSocket.NORMAL_CLOSURE, "").get(5, TimeUnit.SECONDS);
        assertThat(next()).startsWith("CLOSED");
        awaitSubscription(false);
        MessageView missed = send(officer, "offline");

        openSocket(port);
        subscribe(creator);
        assertThat(queries.messageHistory(creator, ticket.id(), 0, 20).items()).containsExactly(first, missed);
        assertThat(queries.conversation(creator, ticket.id()).unreadCount()).isOne();
        MessageView live = send(officer, "live");
        assertThat(event().get("messageId").asString()).isEqualTo(live.id().toString());
    }

    @Test
    void anonymousConnectFails() throws Exception {
        sendFrame("CONNECT\naccept-version:1.2\nhost:localhost");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void queueManagerCannotSubscribeWithoutAssignment() throws Exception {
        connect(manager);
        sendFrame("SUBSCRIBE\nid:live\ndestination:" + topic);
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void wildcardSubscriptionIsRejected() throws Exception {
        connect(creator);
        sendFrame("SUBSCRIBE\nid:live\ndestination:/topic/support/tickets/*");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void clientsCannotPublishDirectly() throws Exception {
        connect(officer);
        sendFrame("SEND\ndestination:" + topic);
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void reassignmentCutsOffExistingOfficerSubscription() throws Exception {
        subscribe(officer);
        send(creator, "before");
        event();
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(1L, manager.accountId(), "Handoff"));
        send(creator, "after");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void revokedMembershipCutsOffExistingCompanySubscription() throws Exception {
        subscribe(creator);
        when(memberships.canRepresent(creator.accountId(), company)).thenReturn(false);
        send(officer, "after");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void expiredCredentialCannotReceiveTheNextMessage() throws Exception {
        subscribe(officer);
        authenticate(officer, Instant.now().minusSeconds(1));
        send(creator, "after");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }

    @Test
    void lossOfRoleCutsOffExistingOfficerSubscription() throws Exception {
        subscribe(officer);
        authenticate(new TicketRequester(officer.accountId(), List.of("CUSTOMER")), Instant.now().plusSeconds(60));
        send(creator, "after");
        assertThat(next()).isEqualTo("CLOSED 1008");
    }
}
