package lk.skillora.support.ticket;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class SuspensionAppealTest {
    private static final String PATH = "/api/v1/support/suspension-appeals";
    private final String key = UUID.randomUUID().toString();
    private final String email = key + "@example.org";
    private final UUID account = UUID.randomUUID();
    private final UUID verifier = UUID.randomUUID();
    @Autowired private SuspensionAppeals appeals;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mvc;
    @Autowired private TicketAttachmentService attachments;
    @Autowired private TicketAssignmentService assignments;
    @Autowired private TicketLifecycleService lifecycle;
    @Autowired private ReferralService referrals;
    @MockitoBean private TicketIntakeAccess.CompanyMembership memberships;

    private MockMultipartHttpServletRequestBuilder request() {
        var request = multipart(PATH);
        request.header("Idempotency-Key", key).param("email", email).param("reference", "SU-408")
                .param("grounds", "Please review the visit.");
        return request;
    }

    private SuspensionAppeals.VerifiedOwner owner(String reference) {
        return new SuspensionAppeals.VerifiedOwner(account, List.of("PROFESSIONAL"), null, email, reference, verifier);
    }

    private UUID pending() {
        return appeals.pending(0, 100).stream().filter(p -> p.email().equals(email)).findFirst().orElseThrow().id();
    }

    @Test
    void retriesReturnAnEmptyAcknowledgementWithoutAccountOrTicketAccess() throws Exception {
        mvc.perform(request()).andExpect(status().isAccepted()).andExpect(content().string(""));
        mvc.perform(request()).andExpect(status().isAccepted()).andExpect(content().string(""));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_suspension_appeal WHERE request_key = ? AND ticket_id IS NULL",
                Long.class, key)).isOne();
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        mvc.perform(get("/api/v1/support/tickets")).andExpect(status().isUnauthorized());
        mvc.perform(post(PATH + "/status").contentType("application/json").content("{\"code\":\"" + key + "\"}"))
                .andExpect(status().isNotFound());
        UUID id = pending();
        assertThatThrownBy(() -> appeals.confirm(id, owner("Different"))).isInstanceOf(TicketIntakeException.class);
    }

    @Test
    void rejectsInvalidIntakeBeforeStoringAnything() throws Exception {
        mvc.perform(multipart(PATH).header("Idempotency-Key", key).param("email", "bad")
                .param("reference", "  ").param("grounds", "")).andExpect(status().isBadRequest());
        mvc.perform(request().file(new MockMultipartFile("file", "bad.pdf", "application/pdf", new byte[]{0})))
                .andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_suspension_appeal WHERE request_key = ?",
                Long.class, key)).isZero();
    }

    @Test
    void statusCodeCannotOutliveCompanyMembership() throws Exception {
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(account, company)).thenReturn(true);
        mvc.perform(request()).andExpect(status().isAccepted());
        String code = appeals.confirm(pending(), new SuspensionAppeals.VerifiedOwner(account,
                List.of("COMPANY"), company, email, "SU-408", verifier));
        String body = "{\"code\":\"" + code + "\"}";
        mvc.perform(post(PATH + "/status").contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(jsonPath("$.ticketStatus").value("OPEN"));
        when(memberships.canRepresent(account, company)).thenReturn(false);
        mvc.perform(post(PATH + "/status").contentType("application/json").content(body))
                .andExpect(status().isNotFound());
    }

    @Test
    void verifiedAppealTransfersEvidenceAndOnlyExposesApprovedStatusUntilExpiry() throws Exception {
        byte[] data = "%PDF-1.4\n1 0 obj\n<<>>\nendobj\n%%EOF".getBytes();
        mvc.perform(request().file(new MockMultipartFile("file", "visit.pdf", "application/pdf", data)))
                .andExpect(status().isAccepted());
        UUID appeal = pending();
        String code = appeals.confirm(appeal, owner("SU-408"));
        UUID ticket = jdbc.queryForObject("SELECT ticket_id FROM support_suspension_appeal WHERE id = ? AND evidence IS NULL",
                UUID.class, appeal);
        UUID file = jdbc.queryForObject("SELECT file_id FROM support_ticket_attachment WHERE ticket_id = ?", UUID.class, ticket);
        assertThat(attachments.download(new TicketRequester(account, List.of("PROFESSIONAL")), ticket, file).content())
                .isEqualTo(data);
        TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
        jdbc.update("INSERT INTO support_referral_access (officer_account_id) VALUES (?)", officer.accountId());
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) SELECT ?, category_id FROM support_ticket WHERE id = ?",
                officer.accountId(), ticket);
        assignments.assign(officer, ticket, new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, ticket, new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
        assertThat(referrals.list(officer, ticket, 0, 5, null).appealReference()).isEqualTo("SU-408");
        var referral = referrals.submit(officer, ticket, new ReferralCreate(ReferralCases.Type.SUSPENSION_APPEAL,
                "Confidential", "SU-408", List.of(file), null, 2L));
        jdbc.update("""
                UPDATE ticket_referral SET state = 'DISPOSITION_RECORDED', active_ticket_id = NULL,
                    approved_update = 'Review complete' WHERE id = ?
                """, referral.id());
        String body = "{\"code\":\"" + code + "\"}";
        mvc.perform(post(PATH + "/status").contentType("application/json").content(body))
                .andExpect(status().isOk()).andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(jsonPath("$.approvedUpdate").value("Review complete"))
                .andExpect(jsonPath("$.referralState").value("DISPOSITION_RECORDED"))
                .andExpect(jsonPath("$.ticketStatus").value("REFERRED_TO_ADMIN"))
                .andExpect(jsonPath("$.reason").doesNotExist()).andExpect(jsonPath("$.ticketId").doesNotExist())
                .andExpect(jsonPath("$.email").doesNotExist());
        jdbc.update("UPDATE support_suspension_appeal SET expires_at = submitted_at WHERE id = ?", appeal);
        mvc.perform(post(PATH + "/status").contentType("application/json").content(body)).andExpect(status().isNotFound());
    }
}
