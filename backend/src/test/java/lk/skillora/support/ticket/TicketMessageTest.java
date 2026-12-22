package lk.skillora.support.ticket;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;
import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@TestPropertySource("/test-database.properties")
class TicketMessageTest {
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());

    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketLifecycleService lifecycle;
    @Autowired
    private TicketQueryService queries;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.SupportUploads uploads;

    private RestTestClient api;
    private CreatedTicket ticket;
    private String path;

    @BeforeEach
    void setUp(@LocalServerPort int port) {
        api = RestTestClient.bindToServer().baseUrl("http://127.0.0.1:" + port + "/api/v1/support").build();
        for (TicketRequester actor : List.of(creator, officer, manager)) {
            String token = actor.accountId().toString();
            when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256").subject(token)
                    .claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(120)).build());
        }
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(creator, "create", new TicketCreate("Question", "Booking", category, null, List.of()));
        path = "/tickets/" + ticket.id() + "/messages";
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), category, manager.accountId(), category);
    }

    @AfterEach
    void removeCommittedFixtures() {
        jdbc.update("""
                DELETE FROM message_attachment WHERE message_id IN
                (SELECT id FROM message WHERE conversation_id = ?)
                """, ticket.conversationId());
        jdbc.update("DELETE FROM message WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id IN (?, ?)",
                officer.accountId(), manager.accountId());
    }

    private void start() {
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
    }

    private RestTestClient.ResponseSpec send(TicketRequester actor, String key, Map<String, ?> body) {
        return api.post().uri(path).header("Authorization", "Bearer " + actor.accountId())
                .header("Idempotency-Key", key).body(body).exchange();
    }

    private JsonNode created(TicketRequester actor, String key, Map<String, ?> body) {
        return send(actor, key, body).expectStatus().isCreated().returnResult(JsonNode.class).getResponseBody();
    }

    private int countMessages() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM message WHERE conversation_id = ?",
                Integer.class, ticket.conversationId());
    }

    @Test
    void sendsTrimmedTextAndReturnsOriginalReceiptOnRetry() {
        JsonNode message = created(creator, "reply", Map.of("body", "  Missing appointment  "));
        assertThat(message.propertyNames()).containsExactlyInAnyOrder("id", "sequence", "senderId", "sentAt", "body", "fileIds");
        assertThat(message.get("sequence").asLong()).isOne();
        assertThat(message.get("senderId").asString()).isEqualTo(creator.accountId().toString());
        assertThat(message.get("body").asString()).isEqualTo("Missing appointment");
        assertThat(message.get("fileIds").size()).isZero();
        assertThat(created(creator, "reply", Map.of("body", "Missing appointment"))).isEqualTo(message);
        send(creator, "reply", Map.of("body", "Different")).expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("IDEMPOTENCY_CONFLICT");
        assertThat(countMessages()).isOne();
        assertThat(queries.conversation(creator, ticket.id()).unreadCount()).isZero();
    }

    @Test
    void rejectsInvalidContentKeysAndSpoofedFields() {
        var valid = Map.of("body", "Test");
        api.post().uri(path).body(valid).exchange().expectStatus().isUnauthorized();
        api.post().uri(path).header("Authorization", "Bearer " + creator.accountId())
                .body(valid).exchange().expectStatus().isBadRequest();
        send(creator, "x".repeat(256), valid).expectStatus().isBadRequest();
        send(creator, "empty", Map.of("body", "  ")).expectStatus().isBadRequest();
        send(creator, "nul", Map.of("body", "bad\0text")).expectStatus().isBadRequest();
        send(creator, "spoof", Map.of("body", "Hello", "senderId", officer.accountId()))
                .expectStatus().isBadRequest();
        UUID file = UUID.randomUUID();
        send(creator, "duplicate", Map.of("fileIds", List.of(file, file))).expectStatus().isBadRequest();
        send(creator, "info", Map.of("fileIds", List.of(file), "requestAdditionalInfo", true))
                .expectStatus().isBadRequest();
        assertThat(countMessages()).isZero();
    }

    @Test
    void attachmentOnlyMessageRequiresCurrentUploadPermissionEvenOnRetry() {
        List<UUID> files = List.of(UUID.randomUUID(), UUID.randomUUID());
        var body = Map.of("fileIds", files);
        send(creator, "proof", body).expectStatus().isForbidden();
        when(uploads.canUse(creator.accountId(), null, files)).thenReturn(true);
        JsonNode result = created(creator, "proof", body);
        assertThat(result.has("body")).isFalse();
        assertThat(result.at("/fileIds/0").asString()).isEqualTo(files.getFirst().toString());
        assertThat(result.at("/fileIds/1").asString()).isEqualTo(files.getLast().toString());
        when(uploads.canUse(creator.accountId(), null, files)).thenReturn(false);
        send(creator, "proof", body).expectStatus().isForbidden();
        assertThat(countMessages()).isOne();
    }


    @Test
    void informationRequestAndCreatorReplyChangeStateOnlyOnce() {
        var question = Map.of("body", "Which date?", "requestAdditionalInfo", true);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        send(officer, "info", question).expectStatus().isEqualTo(409);
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
        send(creator, "info", question).expectStatus().isForbidden();
        assertThat(countMessages()).isZero();

        JsonNode original = created(officer, "info", question);
        assertThat(original.get("sequence").asLong()).isOne();
        assertThat(created(officer, "info", question)).isEqualTo(original);
        send(officer, "info", Map.of("body", "Which date?")).expectStatus().isEqualTo(409);
        created(officer, "follow-up", Map.of("body", "See your receipt for the date."));
        assertThat(queries.detail(creator, ticket.id()).status()).isEqualTo(TicketStatus.WAITING_FOR_USER);
        assertThat(queries.conversation(creator, ticket.id()).unreadCount()).isEqualTo(2);

        created(creator, "info", Map.of("body", "Yesterday"));
        assertThat(created(officer, "info", question)).isEqualTo(original);
        TicketDetail updated = queries.detail(creator, ticket.id());
        assertThat(updated.status()).isEqualTo(TicketStatus.IN_PROGRESS);
        assertThat(updated.version()).isEqualTo(4);
        assertThat(countMessages()).isEqualTo(3);
    }

    @Test
    void queueAccessAloneAndPreviousAssignmentDoNotPermitSendingOrReplaying() {
        start();
        var body = Map.of("body", "Checking");
        send(manager, "check", body).expectStatus().isNotFound();
        created(officer, "check", body);
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(2L, manager.accountId(), "Shift change"));
        send(officer, "check", body).expectStatus().isNotFound();
        send(officer, "another", body).expectStatus().isNotFound();
        assertThat(countMessages()).isOne();
    }

    @Test
    void rejectsNewMessagesAfterResolutionAndClosureButPreservesReceipts() {
        start();
        var body = Map.of("body", "Thanks");
        JsonNode original = created(creator, "thanks", body);
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.RESOLVED, 2L, null, "Fixed"));
        send(creator, "new", body).expectStatus().isEqualTo(409);
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.CLOSED, 3L, null, null));
        send(officer, "new", body).expectStatus().isEqualTo(409);
        assertThat(created(creator, "thanks", body)).isEqualTo(original);
        assertThat(countMessages()).isOne();
    }

    @Test
    void concurrentSendsHaveDistinctConsecutiveSequences() throws Exception {
        List<JsonNode> results = race("second");
        assertThat(results).extracting(result -> result.get("sequence").asLong()).containsExactlyInAnyOrder(1L, 2L);
        assertThat(countMessages()).isEqualTo(2);
    }

    @Test
    void concurrentRetriesShareOneMessage() throws Exception {
        List<JsonNode> results = race("first");
        assertThat(results.getFirst()).isEqualTo(results.getLast());
        assertThat(countMessages()).isOne();
    }

    private List<JsonNode> race(String secondKey) throws Exception {
        var gate = new CyclicBarrier(2);
        var body = Map.of("body", "Hello");
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = workers.submit(() -> {
                gate.await(10, TimeUnit.SECONDS);
                return created(creator, "first", body);
            });
            var second = workers.submit(() -> {
                gate.await(10, TimeUnit.SECONDS);
                return created(creator, secondKey, body);
            });
            return List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS));
        }
    }
}
