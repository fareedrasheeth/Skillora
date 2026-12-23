package lk.skillora.support.ticket;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;
import org.springframework.util.LinkedMultiValueMap;
import tools.jackson.databind.JsonNode;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT,
        properties = {"server.address=127.0.0.1", "support.tickets.reopen-window=7d"})
@TestPropertySource("/test-database.properties")
class TicketWorkflowTest {
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final UUID requesterId = UUID.randomUUID();
    private final UUID officerId = UUID.randomUUID();
    private final UUID colleagueId = UUID.randomUUID();
    private final UUID managerId = UUID.randomUUID();

    @Autowired
    private JdbcTemplate jdbc;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;

    private RestTestClient api;
    private RestTestClient officer;
    private RestTestClient colleague;
    private String other;
    private String verification;

    @BeforeEach
    void setUp(@LocalServerPort int port) {
        api = RestTestClient.bindToServer().baseUrl("http://127.0.0.1:" + port + "/api/v1/support").build();
        officer = signedIn(officerId, OFFICER);
        colleague = signedIn(colleagueId, OFFICER);

        JsonNode categories = get(officer, "/ticket-categories");
        other = categoryId(categories, "Other");
        verification = categoryId(categories, "Verification");
    }

    private RestTestClient signedIn(UUID account, String role) {
        String token = UUID.randomUUID().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(account.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(120)).build());
        return api.mutate().defaultHeader("Authorization", "Bearer " + token).build();
    }

    private String categoryId(JsonNode categories, String name) {
        return categories.values().stream().filter(item -> name.equals(item.get("name").asString()))
                .findFirst().orElseThrow().get("id").asString();
    }

    private void grant(UUID account, String category) {
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, ?)
                """, account, UUID.fromString(category), account.equals(managerId));
    }

    // Each HTTP request commits separately. Only remove data for this test's random accounts.
    @AfterEach
    void removeFixtures() {
        record Created(UUID ticket, UUID conversation) {}
        var created = jdbc.query("""
                SELECT id, conversation_id FROM support_ticket WHERE creator_account_id = ?
                """, (row, index) -> new Created(row.getObject("id", UUID.class),
                        row.getObject("conversation_id", UUID.class)), requesterId);
        for (Created ids : created) {
            jdbc.update("DELETE FROM support_feedback WHERE ticket_id = ?", ids.ticket());
            jdbc.update("DELETE FROM message WHERE conversation_id = ?", ids.conversation());
            jdbc.update("DELETE FROM support_ticket_attachment WHERE ticket_id = ?", ids.ticket());
            jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ids.ticket());
            jdbc.update("DELETE FROM support_ticket WHERE id = ?", ids.ticket());
            jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ids.conversation());
            jdbc.update("DELETE FROM conversation WHERE id = ?", ids.conversation());
        }
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", requesterId);
        jdbc.update("DELETE FROM support_file_asset WHERE uploader_account_id = ?", requesterId);
        jdbc.update("DELETE FROM response_template WHERE managed_by_account_id = ?", managerId);
        jdbc.update("DELETE FROM support_content_access WHERE account_id = ?", managerId);
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id IN (?, ?, ?)",
                officerId, colleagueId, managerId);
    }

    private JsonNode get(RestTestClient actor, String path) {
        return actor.get().uri(path).exchange().expectStatus().isOk().returnResult(JsonNode.class).getResponseBody();
    }

    private RestTestClient.ResponseSpec submit(RestTestClient actor, String key, Map<String, ?> body) {
        return actor.post().uri("/tickets").header("Idempotency-Key", key).body(body).exchange();
    }

    private String create(RestTestClient actor, String subject, String category) {
        JsonNode result = submit(actor, UUID.randomUUID().toString(),
                Map.of("subject", subject, "description", "Private details", "categoryId", category))
                .expectStatus().isCreated().returnResult(JsonNode.class).getResponseBody();
        return result.get("id").asString();
    }

    private RestTestClient.ResponseSpec claim(RestTestClient actor, String id, long version) {
        return actor.put().uri("/tickets/{id}/assignment", id).body(Map.of("expectedVersion", version)).exchange();
    }

    private RestTestClient.ResponseSpec transition(RestTestClient actor, String id, String to, long version) {
        return actor.post().uri("/tickets/{id}/transitions", id)
                .body(Map.of("to", to, "expectedVersion", version)).exchange();
    }

    @Test
    void retryAfterClaimReturnsOriginalReceiptWithoutDuplicatingTheTicket() {
        RestTestClient customer = signedIn(requesterId, "CUSTOMER");
        grant(officerId, other);
        var invalid = Map.of("subject", "Booking", "description", "Missing booking",
                "categoryId", other, "fileIds", List.of(UUID.randomUUID()));
        submit(api, "booking", invalid).expectStatus().isUnauthorized();
        submit(customer, "booking", invalid).expectStatus().isForbidden();

        byte[] proof = "%PDF-1.4\n1 0 obj\n<< /Type /Catalog >>\nendobj\n%%EOF\n".getBytes(StandardCharsets.US_ASCII);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentDispositionFormData("file", "booking.pdf");
        headers.setContentType(MediaType.APPLICATION_PDF);
        var form = new LinkedMultiValueMap<String, Object>();
        form.add("file", new HttpEntity<>(proof, headers));
        JsonNode upload = customer.post().uri("/attachments").contentType(MediaType.MULTIPART_FORM_DATA)
                .body(form).exchange().expectStatus().isCreated().returnResult(JsonNode.class).getResponseBody();
        String file = upload.get("id").asString();
        var body = Map.of("subject", "Booking", "description", "Missing booking",
                "categoryId", other, "fileIds", List.of(file));
        JsonNode receipt = submit(customer, "booking", body).expectStatus().isCreated()
                .returnResult(JsonNode.class).getResponseBody();
        String id = receipt.get("id").asString();
        assertThat(receipt.get("status").asString()).isEqualTo("OPEN");
        assertThat(receipt.get("version").asLong()).isZero();
        String download = "/tickets/" + id + "/attachments/" + file;
        officer.get().uri(download).exchange().expectStatus().isNotFound();
        claim(officer, id, 0).expectStatus().isOk();
        assertThat(officer.get().uri(download).exchange().expectStatus().isOk()
                .returnResult(byte[].class).getResponseBody()).isEqualTo(proof);

        JsonNode replay = submit(customer, "booking", body).expectStatus().isCreated()
                .returnResult(JsonNode.class).getResponseBody();
        assertThat(replay).isEqualTo(receipt);
        submit(customer, "booking", Map.of("subject", "Changed", "description", "New issue", "categoryId", other))
                .expectStatus().isEqualTo(409).expectBody().jsonPath("$.code").isEqualTo("IDEMPOTENCY_CONFLICT");
        assertThat(get(customer, "/tickets?scope=mine").get("totalItems").asLong()).isOne();
        JsonNode current = get(customer, "/tickets/" + id);
        assertThat(current.get("status").asString()).isEqualTo("ASSIGNED");
        assertThat(current.get("fileIds").get(0).asString()).isEqualTo(file);
        assertThat(current.get("conversationId")).isEqualTo(receipt.get("conversationId"));
        assertThat(current.get("statusHistory").findValuesAsString("status")).containsExactly("OPEN", "ASSIGNED");
    }

    @Test
    void professionalPagesThroughOwnTicketsWhileEachOfficerSeesOnlyEligibleSummaries() {
        RestTestClient professional = signedIn(requesterId, "PROFESSIONAL");
        RestTestClient stranger = signedIn(UUID.randomUUID(), "CUSTOMER");
        String first = create(professional, "Calendar unavailable", other);
        String second = create(professional, "Calendar access", verification);
        create(professional, "Different subject", other);

        String search = "/tickets?scope=mine&q=calendar&size=1&page=";
        JsonNode page = get(professional, search + 0);
        assertThat(page.get("totalItems").asLong()).isEqualTo(2);
        assertThat(List.of(page.at("/items/0/id").asString(), get(professional, search + 1).at("/items/0/id").asString()))
                .containsExactlyInAnyOrder(first, second);
        assertThat(get(stranger, search + 0).get("totalItems").asLong()).isZero();
        stranger.get().uri("/tickets/{id}", first).exchange().expectStatus().isNotFound();
        professional.get().uri("/tickets?scope=queue").exchange().expectStatus().isForbidden();

        grant(officerId, other);
        grant(colleagueId, verification);
        String queue = "/tickets?scope=queue&assignment=unassigned&q=";
        assertThat(get(officer, queue + second).get("totalItems").asLong()).isZero();
        JsonNode summary = get(colleague, queue + second).at("/items/0");
        assertThat(summary.get("id").asString()).isEqualTo(second);
        assertThat(summary.propertyNames()).doesNotContain("subject", "description", "creatorId", "conversationId",
                "fileIds", "activityHistory");
        colleague.get().uri("/tickets/{id}", second).exchange().expectStatus().isNotFound();
    }

    @Test
    void revokedCompanyMembershipBlocksListingDetailAndCreationReplay() {
        RestTestClient representative = signedIn(requesterId, "COMPANY");
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(requesterId, company)).thenReturn(true);
        var body = Map.of("subject", "Staff", "description", "Team access", "categoryId", other, "companyId", company);
        submit(representative, "foreign", Map.of("subject", "Staff", "description", "Team access",
                "categoryId", other, "companyId", UUID.randomUUID())).expectStatus().isForbidden();
        JsonNode created = submit(representative, "staff", body).expectStatus().isCreated()
                .returnResult(JsonNode.class).getResponseBody();
        String path = "/tickets/" + created.get("id").asString();
        assertThat(get(representative, path).get("companyId").asString()).isEqualTo(company.toString());
        assertThat(get(representative, "/tickets?scope=mine").at("/items/0/id")).isEqualTo(created.get("id"));

        when(memberships.canRepresent(requesterId, company)).thenReturn(false);
        assertThat(get(representative, "/tickets?scope=mine").get("totalItems").asLong()).isZero();
        representative.get().uri(path).exchange().expectStatus().isNotFound();
        submit(representative, "staff", body).expectStatus().isForbidden();
    }

    @Test
    void managerCanAssignOnlyToAnEligibleOfficerWithoutGainingPrivateAccess() {
        RestTestClient customer = signedIn(requesterId, "CUSTOMER");
        RestTestClient manager = signedIn(managerId, OFFICER);
        grant(managerId, other);
        grant(officerId, verification);
        String id = create(customer, "Missing appointment", other);
        String path = "/tickets/" + id;
        var assignment = Map.of("officerId", officerId, "expectedVersion", 0);

        manager.put().uri(path + "/assignment").body(assignment).exchange().expectStatus().isBadRequest();
        JsonNode unchanged = get(customer, path);
        assertThat(unchanged.get("version").asLong()).isZero();
        assertThat(unchanged.get("status").asString()).isEqualTo("OPEN");
        grant(officerId, other);
        manager.put().uri(path + "/assignment").body(assignment).exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.assigneeId").isEqualTo(officerId.toString())
                .jsonPath("$.subject").doesNotExist().jsonPath("$.activityHistory").doesNotExist();
        manager.get().uri(path).exchange().expectStatus().isNotFound();
        JsonNode assigned = get(officer, path);
        assertThat(assigned.get("subject").asString()).isEqualTo("Missing appointment");
        assertThat(assigned.get("activityHistory").findValuesAsString("kind"))
                .containsExactly("CREATED", "ASSIGNMENT_CHANGED", "STATUS_CHANGED");
    }

    @Test
    void triageTransferResolutionAndReopeningPreserveHistoryAndEnforceOwnership() {
        RestTestClient customer = signedIn(requesterId, "CUSTOMER");
        RestTestClient manager = signedIn(managerId, OFFICER);
        grant(officerId, other);
        grant(officerId, verification);
        grant(managerId, verification);
        grant(colleagueId, verification);
        String id = create(customer, "Registration question", other);
        String path = "/tickets/" + id;
        JsonNode queued = get(officer, "/tickets?scope=queue&assignment=unassigned&q=" + id).at("/items/0");
        claim(officer, id, queued.get("version").asLong()).expectStatus().isOk();
        officer.patch().uri(path).body(Map.of("expectedVersion", 1, "priority", "URGENT",
                        "categoryId", verification, "reason", "Deadline"))
                .exchange().expectStatus().isOk();
        String assigned = "/tickets?scope=assigned&priority=URGENT&categoryId=" + verification + "&q=" + id;
        assertThat(get(officer, assigned).at("/items/0/version").asLong()).isEqualTo(2);

        transition(officer, id, "IN_PROGRESS", 1).expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("STALE_TICKET");
        transition(officer, id, "CLOSED", 2).expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("INVALID_TICKET_TRANSITION");
        transition(officer, id, "IN_PROGRESS", 2).expectStatus().isOk();
        manager.put().uri(path + "/assignment").body(Map.of("expectedVersion", 3,
                        "officerId", colleagueId, "reason", "Shift change"))
                .exchange().expectStatus().isOk().expectBody()
                .jsonPath("$.status").isEqualTo("IN_PROGRESS").jsonPath("$.description").doesNotExist();
        manager.get().uri(path).exchange().expectStatus().isNotFound();
        officer.get().uri(path).exchange().expectStatus().isNotFound();
        assertThat(get(officer, assigned).get("totalItems").asLong()).isZero();
        assertThat(get(colleague, assigned).at("/items/0/version").asLong()).isEqualTo(4);

        var resolution = Map.of("expectedVersion", 4, "to", "RESOLVED", "resolution", "Access restored");
        officer.post().uri(path + "/transitions").body(resolution).exchange().expectStatus().isNotFound();
        colleague.post().uri(path + "/transitions").body(resolution).exchange().expectStatus().isOk();
        transition(colleague, id, "CLOSED", 5).expectStatus().isOk();
        customer.post().uri(path + "/transitions").body(Map.of("expectedVersion", 6,
                        "to", "REOPENED", "reason", "Still locked out")).exchange().expectStatus().isOk();
        transition(colleague, id, "IN_PROGRESS", 7).expectStatus().isOk();

        JsonNode current = get(customer, path);
        assertThat(current.get("version").asLong()).isEqualTo(8);
        assertThat(current.get("assigneeId").asString()).isEqualTo(colleagueId.toString());
        assertThat(current.has("activityHistory")).isFalse();
        assertThat(current.get("statusHistory").findValuesAsString("status")).containsExactly(
                "OPEN", "ASSIGNED", "IN_PROGRESS", "RESOLVED", "CLOSED", "REOPENED", "IN_PROGRESS");
        assertThat(current.at("/statusHistory/3/resolution").asString()).isEqualTo("Access restored");
        JsonNode history = get(colleague, path).get("activityHistory");
        assertThat(history.findValuesAsString("kind")).containsExactly("CREATED", "ASSIGNMENT_CHANGED",
                "STATUS_CHANGED", "PRIORITY_CHANGED", "CATEGORY_CHANGED", "STATUS_CHANGED",
                "ASSIGNMENT_CHANGED", "STATUS_CHANGED", "STATUS_CHANGED", "STATUS_CHANGED", "STATUS_CHANGED");
        assertThat(history.get(6).get("actorId").asString()).isEqualTo(managerId.toString());
        assertThat(history.get(9).get("actorId").asString()).isEqualTo(requesterId.toString());
    }

    @Test
    void editedTemplateReplySurvivesRetirementAndRatingSurvivesReopening() {
        RestTestClient customer = signedIn(requesterId, "CUSTOMER");
        RestTestClient manager = signedIn(managerId, OFFICER);
        grant(officerId, other);
        jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, 'MANAGE_CONTENT')", managerId);
        String templates = "/response-templates";
        String original = "I have confirmed your booking.";
        manager.post().uri(templates).body(Map.of("title", "Confirmation " + managerId,
                        "body", original, "categoryId", other, "active", true))
                .exchange().expectStatus().isCreated();

        String id = create(customer, "Confirm my booking", other);
        String path = "/tickets/" + id;
        claim(officer, id, 0).expectStatus().isOk();
        transition(officer, id, "IN_PROGRESS", 1).expectStatus().isOk();
        String search = templates + "?categoryId=" + other + "&q=" + managerId;
        JsonNode suggestion = get(officer, search).at("/items/0");
        String edited = suggestion.get("body").asString() + " Your visit is on Friday.";
        officer.post().uri(path + "/messages").header("Idempotency-Key", "confirmation")
                .body(Map.of("body", edited)).exchange().expectStatus().isCreated();
        assertThat(get(officer, search).at("/items/0/body").asString()).isEqualTo(original);
        manager.patch().uri(templates + "/{id}", suggestion.get("id").asString())
                .body(Map.of("active", false, "expectedVersion", suggestion.get("version").asLong()))
                .exchange().expectStatus().isOk();
        assertThat(get(officer, search).get("totalItems").asLong()).isZero();
        assertThat(get(customer, path + "/messages").at("/items/0/body").asString()).isEqualTo(edited);

        String feedback = path + "/feedback";
        var rating = Map.of("rating", 4, "comment", "Helpful reply");
        customer.post().uri(feedback).body(rating).exchange().expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("TICKET_NOT_ELIGIBLE");
        resolve(id);
        signedIn(UUID.randomUUID(), "CUSTOMER").post().uri(feedback).body(rating).exchange()
                .expectStatus().isNotFound();
        customer.post().uri(feedback).body(rating).exchange().expectStatus().isCreated();
        assertThat(get(officer, path).has("feedback")).isFalse();
        customer.post().uri(path + "/transitions").body(Map.of("expectedVersion", get(customer, path)
                        .get("version").asLong(), "to", "REOPENED", "reason", "Please check the date"))
                .exchange().expectStatus().isOk();
        transition(officer, id, "IN_PROGRESS", get(officer, path).get("version").asLong()).expectStatus().isOk();
        resolve(id);
        customer.post().uri(feedback).body(Map.of("rating", 1)).exchange().expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("FEEDBACK_EXISTS");
        assertThat(get(customer, path).at("/feedback/rating").asInt()).isEqualTo(4);
    }

    private void resolve(String id) {
        String path = "/tickets/" + id;
        long version = get(officer, path).get("version").asLong();
        officer.post().uri(path + "/transitions").body(Map.of("expectedVersion", version,
                        "to", "RESOLVED", "resolution", "Booking confirmed"))
                .exchange().expectStatus().isOk();
    }

    @Test
    void simultaneousHttpClaimsLeaveOneAssigneeAndOneAssignmentEvent() throws Exception {
        RestTestClient customer = signedIn(requesterId, "CUSTOMER");
        grant(officerId, other);
        grant(colleagueId, other);
        String id = create(customer, "Double claim", other);
        CyclicBarrier start = new CyclicBarrier(2);
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = workers.submit(() -> compete(officer, id, start));
            var second = workers.submit(() -> compete(colleague, id, start));
            int firstStatus = first.get(20, TimeUnit.SECONDS);
            int secondStatus = second.get(20, TimeUnit.SECONDS);
            assertThat(List.of(firstStatus, secondStatus)).containsExactlyInAnyOrder(200, 409);

            RestTestClient winner = firstStatus == 200 ? officer : colleague;
            RestTestClient loser = firstStatus == 200 ? colleague : officer;
            UUID winnerId = firstStatus == 200 ? officerId : colleagueId;
            JsonNode ticket = get(winner, "/tickets/" + id);
            assertThat(ticket.get("assigneeId").asString()).isEqualTo(winnerId.toString());
            assertThat(ticket.get("version").asLong()).isOne();
            assertThat(ticket.get("activityHistory").findValuesAsString("kind"))
                    .containsExactly("CREATED", "ASSIGNMENT_CHANGED", "STATUS_CHANGED");
            loser.get().uri("/tickets/{id}", id).exchange().expectStatus().isNotFound();
        }
    }

    private int compete(RestTestClient actor, String id, CyclicBarrier start) throws Exception {
        start.await(10, TimeUnit.SECONDS);
        var response = claim(actor, id, 0).returnResult(JsonNode.class);
        if (response.getStatus().value() == 409) {
            assertThat(response.getResponseBody().get("code").asString()).isEqualTo("ASSIGNMENT_CONFLICT");
        }
        return response.getStatus().value();
    }
}
