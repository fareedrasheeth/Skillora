package lk.skillora.support.ticket;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
    private String conversationPath;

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
        conversationPath = "/tickets/" + ticket.id() + "/conversation";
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

    private RestTestClient.ResponseSpec history(TicketRequester actor, String query) {
        return api.get().uri(path + query).header("Authorization", "Bearer " + actor.accountId()).exchange();
    }

    private RestTestClient.ResponseSpec markRead(TicketRequester actor, Map<String, ?> body) {
        return api.put().uri(conversationPath + "/read").header("Authorization", "Bearer " + actor.accountId())
                .body(body).exchange();
    }

    private void expectUnread(TicketRequester actor, int count) {
        api.get().uri(conversationPath).header("Authorization", "Bearer " + actor.accountId()).exchange()
                .expectStatus().isOk().expectBody().jsonPath("$.unreadCount").isEqualTo(count);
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
        when(uploads.canUse(creator.accountId(), null, ticket.id(), files)).thenReturn(true);
        JsonNode result = created(creator, "proof", body);
        assertThat(result.has("body")).isFalse();
        assertThat(result.at("/fileIds/0").asString()).isEqualTo(files.getFirst().toString());
        assertThat(result.at("/fileIds/1").asString()).isEqualTo(files.getLast().toString());
        when(uploads.canUse(creator.accountId(), null, ticket.id(), files)).thenReturn(false);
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
    void emptyHistoryUsesTicketPageDefaults() {
        history(creator, "").expectStatus().isOk().expectBody()
                .jsonPath("$.items").isArray().jsonPath("$.items").isEmpty()
                .jsonPath("$.page").isEqualTo(0).jsonPath("$.size").isEqualTo(20)
                .jsonPath("$.totalItems").isEqualTo(0);
    }

    @Test
    void historyPagesPreserveReceiptsAndDoNotMarkMessagesRead() {
        start();
        List<UUID> files = List.of(UUID.randomUUID(), UUID.randomUUID());
        when(uploads.canUse(creator.accountId(), null, ticket.id(), files)).thenReturn(true);
        JsonNode first = created(creator, "proof", Map.of("fileIds", files));
        JsonNode second = created(officer, "checking", Map.of("body", "Checking"));
        JsonNode third = created(creator, "thanks", Map.of("body", "Thank you"));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.RESOLVED, 2L, null, "Fixed"));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.CLOSED, 3L, null, null));

        JsonNode page = history(creator, "?size=2").expectStatus().isOk()
                .returnResult(JsonNode.class).getResponseBody();
        assertThat(page.get("totalItems").asLong()).isEqualTo(3);
        assertThat(page.get("size").asInt()).isEqualTo(2);
        assertThat(page.get("items").size()).isEqualTo(2);
        assertThat(page.at("/items/0")).isEqualTo(first);
        assertThat(page.at("/items/1")).isEqualTo(second);

        JsonNode last = history(officer, "?page=1&size=2").expectStatus().isOk()
                .returnResult(JsonNode.class).getResponseBody();
        assertThat(last.get("page").asInt()).isOne();
        assertThat(last.get("items").size()).isOne();
        assertThat(last.at("/items/0")).isEqualTo(third);
        history(creator, "?page=2&size=2").expectStatus().isOk().expectBody()
                .jsonPath("$.items").isEmpty().jsonPath("$.totalItems").isEqualTo(3);
        assertThat(queries.conversation(creator, ticket.id()).unreadCount()).isOne();
        assertThat(queries.conversation(officer, ticket.id()).unreadCount()).isEqualTo(2);
    }

    @Test
    void historyRequiresAuthenticationAndCurrentParticipation() {
        start();
        created(officer, "check", Map.of("body", "Checking"));
        api.get().uri(path).exchange().expectStatus().isUnauthorized();
        history(manager, "").expectStatus().isNotFound();
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(2L, manager.accountId(), "Shift change"));
        history(officer, "").expectStatus().isNotFound().expectBody().jsonPath("$.code").isEqualTo("TICKET_NOT_FOUND");
        history(manager, "?size=100").expectStatus().isOk().expectBody()
                .jsonPath("$.items[0].senderId").isEqualTo(officer.accountId().toString());
    }

    @ParameterizedTest
    @ValueSource(strings = {"?page=-1", "?page=2147483647", "?size=0", "?size=101", "?size=abc"})
    void rejectsInvalidHistoryPagination(String query) {
        history(creator, query).expectStatus().isBadRequest().expectBody()
                .jsonPath("$.code").isEqualTo("VALIDATION_ERROR");
    }

    @Test
    void readMarkersAreInclusiveIndependentAndForwardOnly() {
        start();
        String first = created(officer, "question", Map.of("body", "Which day?")).get("id").asString();
        String reply = created(creator, "reply", Map.of("body", "Monday")).get("id").asString();
        String last = created(officer, "thanks", Map.of("body", "Thanks")).get("id").asString();
        expectUnread(creator, 2);
        expectUnread(officer, 1);

        markRead(creator, Map.of("throughMessageId", first)).expectStatus().isNoContent().expectBody().isEmpty();
        expectUnread(creator, 1);
        markRead(creator, Map.of("throughMessageId", last)).expectStatus().isNoContent();
        markRead(creator, Map.of("throughMessageId", last)).expectStatus().isNoContent();
        markRead(creator, Map.of("throughMessageId", first)).expectStatus().isNoContent();
        expectUnread(creator, 0);
        expectUnread(officer, 1);

        created(officer, "update", Map.of("body", "I found the booking."));
        expectUnread(creator, 1);
        markRead(officer, Map.of("throughMessageId", reply)).expectStatus().isNoContent();
        expectUnread(officer, 0);
        expectUnread(creator, 1);
        assertThat(queries.detail(creator, ticket.id()).version()).isEqualTo(2);
    }

    @Test
    void readMarkerRequiresAValidMessageAndRejectsClientSuppliedIdentityOrSequence() {
        start();
        String id = created(officer, "question", Map.of("body", "When?")).get("id").asString();
        markRead(creator, Map.of()).expectStatus().isBadRequest();
        markRead(creator, Map.of("throughMessageId", "bad-id")).expectStatus().isBadRequest();
        markRead(creator, Map.of("throughMessageId", id, "accountId", officer.accountId())).expectStatus().isBadRequest();
        markRead(creator, Map.of("throughMessageId", id, "sequence", 99)).expectStatus().isBadRequest();
        markRead(creator, Map.of("throughMessageId", UUID.randomUUID())).expectStatus().isNotFound()
                .expectBody().jsonPath("$.code").isEqualTo("MESSAGE_NOT_FOUND");
        expectUnread(creator, 1);
    }

    @Test
    void onlyCurrentParticipantsCanMarkMessagesRead() {
        start();
        var marker = Map.of("throughMessageId", created(creator, "first", Map.of("body", "Hello")).get("id").asString());
        api.put().uri(conversationPath + "/read").body(marker).exchange().expectStatus().isUnauthorized();
        markRead(manager, marker).expectStatus().isNotFound();
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(2L, manager.accountId(), "Shift change"));
        markRead(officer, marker).expectStatus().isNotFound();
        expectUnread(manager, 1);
        markRead(manager, marker).expectStatus().isNoContent();
        expectUnread(manager, 0);
    }

    @Test
    void concurrentMarkersKeepTheFurthestReadPosition() throws Exception {
        start();
        var first = created(officer, "first", Map.of("body", "Checking"));
        var second = created(officer, "second", Map.of("body", "Update"));
        var gate = new CyclicBarrier(2);
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var requests = List.of(first, second).stream().map(message -> workers.submit(() -> {
                gate.await(10, TimeUnit.SECONDS);
                return markRead(creator, Map.of("throughMessageId", message.get("id").asString()));
            })).toList();
            for (var request : requests) {
                request.get(20, TimeUnit.SECONDS).expectStatus().isNoContent();
            }
        }
        expectUnread(creator, 0);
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
