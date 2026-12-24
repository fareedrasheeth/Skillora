package lk.skillora.support.ticket;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
class ReferralWorkflowTest {
    @Autowired private MockMvc mvc;
    @Autowired private JsonMapper json;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private TicketIntakeService intake;
    @Autowired private TicketAttachmentService attachments;
    @Autowired private TicketAssignmentService assignments;
    @Autowired private TicketLifecycleService lifecycle;
    @Autowired private TicketMessageService messages;
    @MockitoBean private JwtDecoder decoder;
    @MockitoBean private ReferralCases cases;

    private final TicketRequester creator = actor("CUSTOMER");
    private final TicketRequester officer = actor("CUSTOMER_SUPPORT_OFFICER");
    private final TicketRequester admin = actor("ADMINISTRATOR");
    private final TicketRequester stranger = actor("CUSTOMER_SUPPORT_OFFICER");
    private CreatedTicket ticket;
    private UUID file;
    private String path;
    private String referrals;

    private TicketRequester actor(String role) {
        return new TicketRequester(UUID.randomUUID(), List.of(role));
    }

    @BeforeEach
    void prepare() {
        for (var actor : List.of(creator, officer, admin, stranger)) {
            String token = actor.accountId().toString();
            when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                    .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(120)).build());
        }
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        file = upload();
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Help", "Booking issue", category, null, List.of(file)));
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                officer.accountId(), category);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
        path = "/api/v1/support/tickets/" + ticket.id();
        referrals = path + "/referrals";
    }

    private UUID upload() {
        return attachments.uploadForIntake(creator, null, new MockMultipartFile("file", "receipt.pdf",
                "application/pdf", "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF".getBytes())).id();
    }

    @AfterEach
    void cleanup() {
        jdbc.update("DELETE FROM ticket_referral_audit WHERE referral_id IN (SELECT id FROM ticket_referral WHERE ticket_id = ?)", ticket.id());
        jdbc.update("DELETE FROM ticket_referral_evidence WHERE referral_id IN (SELECT id FROM ticket_referral WHERE ticket_id = ?)",
                ticket.id());
        jdbc.update("DELETE FROM ticket_referral WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket_attachment WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM message_attachment WHERE message_id IN (SELECT id FROM message WHERE conversation_id = ?)",
                ticket.conversationId());
        jdbc.update("DELETE FROM message WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM support_file_asset WHERE message_ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_file_asset WHERE uploader_account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id = ?", officer.accountId());
        jdbc.update("DELETE FROM support_referral_access WHERE officer_account_id = ?", officer.accountId());
        jdbc.update("DELETE FROM support_oversight_audit_ticket WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_oversight_audit WHERE admin_account_id = ?", admin.accountId());
    }

    private void grant() {
        jdbc.update("INSERT INTO support_referral_access (officer_account_id) VALUES (?)", officer.accountId());
    }

    private ResultActions send(TicketRequester actor, MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (body != null) request.contentType("application/json").content(json.writeValueAsBytes(body));
        return mvc.perform(request.header("Authorization", "Bearer " + actor.accountId()));
    }

    private Map<String, ?> referral(UUID evidence) {
        return Map.of("caseType", "WARRANTY", "reason", "Private note", "reference", "B17",
                "expectedVersion", 2, "evidenceIds", List.of(evidence));
    }

    @Test
    void evidencePickerListsOnlyLinkedTicketAndMessageFilesForThePermittedOfficer() throws Exception {
        String evidence = referrals + "/evidence";
        send(officer, get(evidence), null).andExpect(status().isForbidden());
        grant();
        send(creator, get(evidence), null).andExpect(status().isForbidden());
        send(stranger, get(evidence), null).andExpect(status().isNotFound());
        var proof = new MockMultipartFile("file", "proof.pdf", "application/pdf",
                "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF".getBytes());
        UUID linked = attachments.uploadForMessage(creator, ticket.id(), proof).id();
        attachments.uploadForMessage(creator, ticket.id(), proof);
        messages.send(creator, ticket.id(), "evidence", new SupportMessageCreate("Proof", List.of(linked), false));
        send(officer, get(evidence), null).andExpect(status().isOk()).andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[*].fileName").value(org.hamcrest.Matchers.containsInAnyOrder("receipt.pdf", "proof.pdf")))
                .andExpect(jsonPath("$.items[0].content").doesNotExist());
        send(officer, get(evidence + "?page=1&size=1"), null).andExpect(jsonPath("$.items.length()").value(1));
        send(officer, post(referrals), Map.of("caseType", "DISPUTE", "reason", "Review", "expectedVersion", 2,
                "evidenceIds", List.of(linked, file))).andExpect(status().isCreated());
        send(officer, get(referrals + "?size=1"), null).andExpect(jsonPath("$.items[0].evidenceIds.length()").value(2));
        jdbc.update("UPDATE support_referral_access SET active = false WHERE officer_account_id = ?", officer.accountId());
        send(officer, get(evidence), null).andExpect(status().isForbidden());
        send(officer, get(referrals), null).andExpect(jsonPath("$.items[0].evidenceIds").doesNotExist());
    }

    @Test
    void onlyCurrentOfficerWithGrantCanSubmitAndOnlyPublishedFilesQualify() throws Exception {
        send(officer, post(referrals), referral(file)).andExpect(status().isForbidden());
        grant();
        send(stranger, get(referrals), null).andExpect(status().isNotFound());
        send(stranger, post(referrals), referral(file)).andExpect(status().isNotFound());
        send(creator, post(referrals), referral(file)).andExpect(status().isForbidden());
        send(officer, post(referrals), referral(upload())).andExpect(status().isBadRequest());
        send(officer, post(referrals), Map.of("caseType", "WARRANTY", "reason", "Check", "expectedVersion", 2))
                .andExpect(status().isBadRequest());
        send(officer, post(referrals), Map.of("caseType", "FRAUD", "reason", " ", "expectedVersion", 2))
                .andExpect(status().isBadRequest());
        send(officer, post(referrals), Map.of("caseType", 0, "reason", "Check", "expectedVersion", 2))
                .andExpect(status().isBadRequest());
        send(officer, post(referrals), Map.of("caseType", "FRAUD", "reason", "Check", "expectedVersion", 1))
                .andExpect(status().isConflict());
        send(officer, post(referrals), Map.of("caseType", "FRAUD", "reason", "Check", "expectedVersion", 2,
                "caseIdHint", UUID.randomUUID())).andExpect(status().isBadRequest());
        send(creator, get(path), null).andExpect(jsonPath("$.status").value("IN_PROGRESS"))
                .andExpect(jsonPath("$.version").value(2));
        send(officer, get(referrals), null).andExpect(jsonPath("$.totalItems").value(0));
    }

    @Test
    void onlyVerifiedCaseWorkCanReleaseTheCurrentReferral() throws Exception {
        grant();
        var result = send(officer, post(referrals), referral(file)).andExpect(status().isCreated())
                .andExpect(jsonPath("$.state").value("PENDING")).andExpect(jsonPath("$.evidenceIds[0]").value(file.toString()));
        UUID id = UUID.fromString(json.readTree(result.andReturn().getResponse().getContentAsString()).get("id").asString());
        var context = new ReferralCases.Context(id, ticket.id(), creator.accountId(), null, ReferralCases.Type.WARRANTY, "B17");
        String base = "/api/v1/admin/support-referrals/" + id;
        UUID caseId = UUID.randomUUID();
        var link = Map.of("caseId", caseId, "expectedVersion", 0);
        send(officer, put(base + "/case-link"), link).andExpect(status().isForbidden());
        send(admin, put(base + "/case-link"), link).andExpect(status().isNotFound());
        jdbc.update("INSERT INTO support_oversight_access (admin_account_id, ticket_id, purpose) VALUES (?, ?, 'REFERRAL')",
                admin.accountId(), ticket.id());
        send(admin, get(referrals).header("X-Oversight-Purpose", "REFERRAL").header("X-Oversight-Reason", "Review"), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].reason").value("Private note"))
                .andExpect(jsonPath("$.items[0].evidenceIds[0]").value(file.toString()));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_oversight_audit WHERE admin_account_id = ?",
                Long.class, admin.accountId())).isOne();
        when(cases.link(admin.accountId(), context, caseId)).thenReturn(true);
        send(admin, put(base + "/case-link"), link).andExpect(status().isOk()).andExpect(jsonPath("$.state").value("LINKED"));
        send(admin, put(base + "/case-link"), link).andExpect(status().isConflict());
        var resume = Map.of("to", "IN_PROGRESS", "expectedVersion", 3);
        send(officer, post(path + "/transitions"), resume).andExpect(status().isConflict());
        var sync = Map.of("expectedVersion", 1);
        send(admin, put(base + "/disposition"), Map.of("expectedVersion", 1, "approvedUpdate", "Forged"))
                .andExpect(status().isBadRequest());
        send(admin, put(base + "/disposition"), sync).andExpect(status().isConflict());
        when(cases.recordedDisposition(admin.accountId(), context, caseId))
                .thenReturn(new ReferralCases.Disposition("Review complete"));
        send(admin, put(base + "/disposition"), sync).andExpect(status().isOk());
        send(admin, put(base + "/disposition"), sync).andExpect(status().isConflict());
        send(creator, get(referrals), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].approvedUpdate").value("Review complete"))
                .andExpect(jsonPath("$.items[0].caseType").doesNotExist())
                .andExpect(jsonPath("$.items[0].caseId").doesNotExist())
                .andExpect(jsonPath("$.items[0].reason").doesNotExist())
                .andExpect(jsonPath("$.items[0].reference").doesNotExist())
                .andExpect(jsonPath("$.items[0].evidenceIds").doesNotExist());
        send(creator, get(path), null).andExpect(jsonPath("$.status").value("REFERRED_TO_ADMIN"));
        send(officer, post(path + "/transitions"), resume).andExpect(status().isOk());
        send(officer, post(referrals), Map.of("caseType", "DISPUTE", "reason", "New issue", "expectedVersion", 4))
                .andExpect(status().isCreated());
        send(officer, post(path + "/transitions"), Map.of("to", "IN_PROGRESS", "expectedVersion", 5))
                .andExpect(status().isConflict());
        send(officer, get(referrals + "?size=1&page=1"), null).andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items[0].state").value("DISPOSITION_RECORDED"));
    }

    @Test
    void simultaneousSubmissionsCommitOnce() throws Exception {
        grant();
        CyclicBarrier start = new CyclicBarrier(2);
        Callable<Integer> attempt = () -> {
            start.await(5, TimeUnit.SECONDS);
            return send(officer, post(referrals), referral(file)).andReturn().getResponse().getStatus();
        };
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = pool.submit(attempt);
            var second = pool.submit(attempt);
            assertThat(List.of(first.get(15, TimeUnit.SECONDS), second.get(15, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(201, 409);
        }
        send(officer, get(referrals), null).andExpect(jsonPath("$.totalItems").value(1));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_ticket_event WHERE ticket_id = ? AND new_value = 'REFERRED_TO_ADMIN'",
                Long.class, ticket.id())).isOne();
    }
}
