package lk.skillora.support.ticket;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static lk.skillora.support.ticket.TicketOversightService.Operation.*;
import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketOversightTest {
    private static final String TICKETS = "/api/v1/support/tickets";
    private static final String PURPOSE = "X-Oversight-Purpose";
    private static final String REASON = "X-Oversight-Reason";
    private static final String AUTH = "Authorization";
    private final UUID admin = UUID.randomUUID();
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketMessageService messages;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoSpyBean
    private TicketOversightService.AuditRecorder audit;

    private UUID category;
    private CreatedTicket ticket;
    private String path;

    @BeforeEach
    void setUp() {
        authenticate("ADMINISTRATOR");
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = create();
        path = TICKETS + "/" + ticket.id();
    }

    private void authenticate(String role) {
        when(decoder.decode("admin")).thenReturn(Jwt.withTokenValue("admin").header("alg", "RS256")
                .subject(admin.toString()).claim("roles", List.of(role)).expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private CreatedTicket create() {
        return intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Private subject", "Private details", category, null, List.of()));
    }

    private void grant(CreatedTicket target, String purpose) {
        jdbc.update("INSERT INTO support_oversight_access (admin_account_id, ticket_id, purpose) VALUES (?, ?, ?)",
                admin, target.id(), purpose);
    }

    private ResultActions read(String url, String purpose) throws Exception {
        return mvc.perform(get(url).header(AUTH, "Bearer admin").header(PURPOSE, purpose)
                .header(REASON, " Review case 123 "));
    }

    @Test
    void roleAndGrantAreBothRequired() throws Exception {
        mvc.perform(get(path).header(PURPOSE, "AUDIT").header(REASON, "Review")).andExpect(status().isUnauthorized());
        read(TICKETS + "?scope=oversight", "AUDIT").andExpect(status().isForbidden());
        read(path, "AUDIT").andExpect(status().isNotFound());
        grant(ticket, "AUDIT");
        authenticate("CUSTOMER_SUPPORT_OFFICER");
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue) VALUES (?, ?, TRUE)",
                admin, category);
        read(path, "AUDIT").andExpect(status().isForbidden());
        read(TICKETS + "?scope=oversight", "AUDIT").andExpect(status().isForbidden());
        verifyNoInteractions(audit);
    }

    @Test
    void reasonAndPurposeAreMandatoryAndNormalReadsStayRestricted() throws Exception {
        grant(ticket, "AUDIT");
        mvc.perform(get(path).header(AUTH, "Bearer admin")).andExpect(status().isNotFound());
        mvc.perform(get(path).header(AUTH, "Bearer admin").header(PURPOSE, "AUDIT")).andExpect(status().isBadRequest());
        mvc.perform(get(path).header(AUTH, "Bearer admin").header(REASON, "Review")).andExpect(status().isBadRequest());
        for (String reason : List.of("   ", "x".repeat(501))) {
            mvc.perform(get(path).header(AUTH, "Bearer admin").header(PURPOSE, "AUDIT").header(REASON, reason))
                    .andExpect(status().isBadRequest());
        }
        read(path, "OTHER").andExpect(status().isBadRequest());
        read(TICKETS + "?scope=queue", "AUDIT").andExpect(status().isBadRequest());
        verifyNoInteractions(audit);
    }

    @Test
    void listFiltersByPurposeAndGrantBeforeCountingAndPaging() throws Exception {
        grant(ticket, "AUDIT");
        grant(create(), "REFERRAL");
        create();
        String list = TICKETS + "?scope=oversight&size=1";
        read(list, "AUDIT").andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(ticket.id().toString()))
                .andExpect(jsonPath("$.items[0].subject").doesNotExist())
                .andExpect(jsonPath("$.items[0].creatorId").doesNotExist());
        read(list + "&page=1", "AUDIT").andExpect(jsonPath("$.items").isEmpty());
        read(list + "&q=Private", "AUDIT").andExpect(jsonPath("$.totalItems").value(0));
        var recorded = ArgumentCaptor.forClass(TicketOversightService.Access.class);
        verify(audit, times(3)).record(recorded.capture());
        var first = recorded.getAllValues().getFirst();
        assertThat(first.operation()).isEqualTo(LIST);
        assertThat(first.ticketIds()).containsExactly(ticket.id());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_oversight_audit WHERE admin_account_id = ?",
                Integer.class, admin)).isEqualTo(3);
        assertThat(jdbc.queryForList("""
                SELECT request_id FROM support_oversight_audit_ticket WHERE ticket_id = ?
                """, UUID.class, ticket.id())).containsExactly(first.requestId());
    }

    @Test
    void oversightReadsPrivateRecordsWithoutJoiningOrChangingTheConversation() throws Exception {
        grant(ticket, "REFERRAL");
        messages.send(creator, ticket.id(), "question", new SupportMessageCreate("Any news?", List.of(), false));
        read(path, "AUDIT").andExpect(status().isNotFound());
        read(path, "REFERRAL").andExpect(status().isOk())
                .andExpect(jsonPath("$.description").value("Private details"))
                .andExpect(jsonPath("$.activityHistory").doesNotHaveJsonPath());
        read(path + "/conversation", "REFERRAL").andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0)).andExpect(jsonPath("$.lastMessageAt").exists());
        read(path + "/messages", "REFERRAL").andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].body").value("Any news?"));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM conversation_participant WHERE conversation_id = ?",
                Integer.class, ticket.conversationId())).isOne();
        var recorded = ArgumentCaptor.forClass(TicketOversightService.Access.class);
        verify(audit, times(3)).record(recorded.capture());
        assertThat(recorded.getAllValues()).extracting(TicketOversightService.Access::operation)
                .containsExactly(DETAIL, CONVERSATION, MESSAGES);
        assertThat(recorded.getAllValues()).allSatisfy(access -> {
            assertThat(access.adminId()).isEqualTo(admin);
            assertThat(access.reason()).isEqualTo("Review case 123");
            assertThat(access.purpose()).isEqualTo("REFERRAL");
            assertThat(access.ticketIds()).containsExactly(ticket.id());
            assertThat(jdbc.queryForObject("""
                    SELECT a.operation FROM support_oversight_audit a
                    JOIN support_oversight_audit_ticket t ON a.request_id = t.request_id
                    WHERE a.request_id = ? AND a.admin_account_id = ? AND t.ticket_id = ?
                      AND a.reason = 'Review case 123' AND a.purpose = 'REFERRAL'
                      AND a.occurred_at IS NOT NULL AND a.file_id IS NULL
                    """, String.class, access.requestId(), admin, ticket.id())).isEqualTo(access.operation().name());
        });
    }

    @Test
    void grantsApplyOnlyToLinkedFilesAndRevocationTakesEffectOnTheNextRequest() throws Exception {
        grant(ticket, "AUDIT");
        UUID file = UUID.randomUUID();
        byte[] bytes = {1, 2, 3};
        jdbc.update("""
                INSERT INTO support_file_asset (id, uploader_account_id, file_name, content_type, content)
                VALUES (?, ?, 'proof.pdf', 'application/pdf', ?)
                """, file, creator.accountId(), bytes);
        String download = path + "/attachments/" + file;
        read(download, "AUDIT").andExpect(status().isNotFound());
        jdbc.update("INSERT INTO support_ticket_attachment (ticket_id, file_id) VALUES (?, ?)", ticket.id(), file);
        read(download, "AUDIT").andExpect(status().isOk()).andExpect(content().bytes(bytes));
        jdbc.update("UPDATE support_oversight_access SET active = FALSE WHERE admin_account_id = ?", admin);
        for (String url : List.of(path, path + "/messages", path + "/conversation", download)) {
            read(url, "AUDIT").andExpect(status().isNotFound());
        }
        read(TICKETS + "?scope=oversight", "AUDIT").andExpect(status().isForbidden());
        var recorded = ArgumentCaptor.forClass(TicketOversightService.Access.class);
        verify(audit).record(recorded.capture());
        assertThat(recorded.getValue().operation()).isEqualTo(DOWNLOAD);
        assertThat(recorded.getValue().fileId()).isEqualTo(file);
        assertThat(jdbc.queryForList("""
                SELECT file_id FROM support_oversight_audit WHERE admin_account_id = ? AND operation = 'DOWNLOAD'
                """, UUID.class, admin)).containsExactly(file);
    }

    @Test
    void oversightDoesNotAllowParticipationOrTicketChanges() throws Exception {
        grant(ticket, "AUDIT");
        mvc.perform(post(path + "/messages").header(AUTH, "Bearer admin").header("Idempotency-Key", "reply")
                .header(PURPOSE, "AUDIT").header(REASON, "Review").contentType("application/json")
                .content("{\"body\":\"Hello\"}")).andExpect(status().isNotFound());
        mvc.perform(put(path + "/conversation/read").header(AUTH, "Bearer admin").contentType("application/json")
                .content("{\"throughMessageId\":\"" + UUID.randomUUID() + "\"}")).andExpect(status().isNotFound());
        mvc.perform(put(path + "/assignment").header(AUTH, "Bearer admin").contentType("application/json")
                .content("{\"expectedVersion\":0}")).andExpect(status().isForbidden());
        mvc.perform(post(path + "/transitions").header(AUTH, "Bearer admin").contentType("application/json")
                .content("{\"to\":\"IN_PROGRESS\",\"expectedVersion\":0}")).andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT version FROM support_ticket WHERE id = ?", Long.class, ticket.id())).isZero();
        verifyNoInteractions(audit);
    }

    @Test
    void failedAuditBlocksTheResponse() throws Exception {
        grant(ticket, "AUDIT");
        doThrow(new org.springframework.dao.DataAccessResourceFailureException("Audit offline"))
                .when(audit).record(any());
        read(path, "AUDIT").andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("OVERSIGHT_AUDIT_UNAVAILABLE"))
                .andExpect(jsonPath("$.description").doesNotExist());
    }

    @Test
    void nonSupportConversationsRemainHidden() throws Exception {
        grant(ticket, "AUDIT");
        jdbc.update("UPDATE conversation SET purpose = 'SERVICE' WHERE id = ?", ticket.conversationId());
        read(path + "/messages", "AUDIT").andExpect(status().isNotFound());
        verifyNoInteractions(audit);
    }
}
