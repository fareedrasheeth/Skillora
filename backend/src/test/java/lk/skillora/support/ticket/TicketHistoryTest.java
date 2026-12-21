package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
class TicketHistoryTest {
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager entities;
    @Autowired
    private TransactionTemplate transactions;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketTriageService triage;
    @Autowired
    private TicketLifecycleService lifecycle;
    @Autowired
    private TicketQueryService queries;
    @Autowired
    private TicketEventRecorder events;
    @MockitoBean
    private JwtDecoder decoder;

    private CreatedTicket ticket;

    @BeforeEach
    void claimTicket() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Question", "Booking issue", category, null, List.of()));
        grant(category);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, "On duty"));
    }

    private void grant(UUID category) {
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                officer.accountId(), category);
    }

    @AfterEach
    void cleanUpCommittedTransactions() {
        jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id = ?", officer.accountId());
    }

    private ResultActions detail(TicketRequester actor) throws Exception {
        String token = actor.accountId().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(60)).build());
        return mvc.perform(get("/api/v1/support/tickets/{id}", ticket.id()).header("Authorization", "Bearer " + token));
    }

    private void start() {
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
    }

    @Test
    void assigneeSeesOrderedChangesGroupedByVersionAndCreatorSeesOnlyStatuses() throws Exception {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Verification'", UUID.class);
        grant(category);
        triage.update(officer, ticket.id(), new TicketTriage(1L, TicketPriority.HIGH, category, "Deadline"));
        detail(officer).andExpect(status().isOk())
                .andExpect(jsonPath("$.activityHistory.length()").value(5))
                .andExpect(jsonPath("$.activityHistory[0].kind").value("CREATED"))
                .andExpect(jsonPath("$.activityHistory[0].actorId").value(creator.accountId().toString()))
                .andExpect(jsonPath("$.activityHistory[1].kind").value("ASSIGNMENT_CHANGED"))
                .andExpect(jsonPath("$.activityHistory[1].reason").value("On duty"))
                .andExpect(jsonPath("$.activityHistory[2].kind").value("STATUS_CHANGED"))
                .andExpect(jsonPath("$.activityHistory[3].ticketVersion").value(2))
                .andExpect(jsonPath("$.activityHistory[3].oldValue").value("MEDIUM"))
                .andExpect(jsonPath("$.activityHistory[3].newValue").value("HIGH"))
                .andExpect(jsonPath("$.activityHistory[4].ticketVersion").value(2))
                .andExpect(jsonPath("$.activityHistory[4].sequence").value(5))
                .andExpect(jsonPath("$.activityHistory[4].kind").value("CATEGORY_CHANGED"))
                .andExpect(jsonPath("$.activityHistory[4].occurredAt").exists())
                .andExpect(jsonPath("$.activityHistory[4].requestId").doesNotExist());
        detail(creator).andExpect(status().isOk())
                .andExpect(jsonPath("$.statusHistory.length()").value(2))
                .andExpect(jsonPath("$.activityHistory").doesNotExist());
    }

    @Test
    void creatorCanReadPreviousResolutionButNotOfficerNotes() throws Exception {
        start();
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.RESOLVED, 2L, "Internal", "Fixed"));
        lifecycle.transition(creator, ticket.id(), new TicketTransition(TicketStatus.REOPENED, 3L, "Still failing", null));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 4L, null, null));
        detail(creator).andExpect(status().isOk())
                .andExpect(jsonPath("$.resolution").doesNotExist())
                .andExpect(jsonPath("$.statusHistory[3].resolution").value("Fixed"))
                .andExpect(jsonPath("$.statusHistory[3].reason").doesNotExist())
                .andExpect(jsonPath("$.activityHistory").doesNotExist());
    }

    @Test
    void referralDetailsStayOutOfTheOfficerTimeline() throws Exception {
        start();
        transactions.executeWithoutResult(tx -> lifecycle.referralCreated(officer, ticket.id(), 2, "Restricted"));
        detail(officer).andExpect(status().isOk())
                .andExpect(jsonPath("$.activityHistory[4].newValue").value("REFERRED_TO_ADMIN"))
                .andExpect(jsonPath("$.activityHistory[4].reason").doesNotExist());
    }

    @Test
    void competingTransitionCannotLeakIntoOlderSnapshotOrBeOverwrittenByTriage() {
        TransactionTemplate competing = new TransactionTemplate(transactions.getTransactionManager());
        competing.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        assertThatThrownBy(() -> transactions.executeWithoutResult(tx -> {
            // Hold version 1 in this persistence context while a second transaction commits version 2.
            entities.find(SupportTicket.class, ticket.id());
            competing.executeWithoutResult(other -> start());
            TicketDetail snapshot = queries.detail(officer, ticket.id());
            assertThat(snapshot.version()).isEqualTo(1);
            assertThat(snapshot.statusHistory()).hasSize(2);
            assertThat(snapshot.activityHistory()).hasSize(3);
            triage.update(officer, ticket.id(), new TicketTriage(1L, TicketPriority.HIGH, null, "Stale edit"));
        })).isInstanceOfSatisfying(TicketIntakeException.class, error -> assertThat(error.code).isEqualTo("STALE_TICKET"));

        TicketDetail current = queries.detail(officer, ticket.id());
        assertThat(current.status()).isEqualTo(TicketStatus.IN_PROGRESS);
        assertThat(current.priority()).isEqualTo(TicketPriority.MEDIUM);
        assertThat(current.activityHistory()).hasSize(4);
        assertThat(current.activityHistory().getLast().ticketVersion()).isEqualTo(2);
    }

    @Test
    void historyCannotBeAppendedWithoutUpdatingTheTicket() {
        assertThatThrownBy(() -> transactions.executeWithoutResult(tx -> {
            SupportTicket unchanged = entities.find(SupportTicket.class, ticket.id());
            events.record(unchanged, officer.accountId(), TicketIntakeException::staleTicket,
                    new TicketEventRecorder.Change(SupportTicketEvent.Kind.PRIORITY_CHANGED, "MEDIUM", "HIGH", null));
        })).isInstanceOf(IllegalStateException.class).hasMessageContaining("changed ticket");
        assertThat(queries.detail(officer, ticket.id()).activityHistory()).hasSize(3);
    }

    @Test
    void duplicateHistoryEntryRollsBackTheWholeUpdate() {
        assertThatThrownBy(() -> transactions.executeWithoutResult(tx -> {
            // Force a duplicate kind for the next version, with a different event sequence.
            jdbc.update("""
                    INSERT INTO support_ticket_event (id, ticket_id, actor_account_id, request_id, ticket_version,
                        event_sequence, kind, new_value, occurred_at)
                    VALUES (?, ?, ?, ?, 2, 4, 'STATUS_CHANGED', 'IN_PROGRESS', CURRENT_TIMESTAMP)
                    """, UUID.randomUUID(), ticket.id(), officer.accountId(), UUID.randomUUID());
            start();
        })).hasRootCauseInstanceOf(java.sql.SQLException.class)
                .hasStackTraceContaining("ticket_event_version_kind");

        TicketDetail unchanged = queries.detail(officer, ticket.id());
        assertThat(unchanged.version()).isEqualTo(1);
        assertThat(unchanged.status()).isEqualTo(TicketStatus.ASSIGNED);
        assertThat(unchanged.activityHistory()).hasSize(3);
    }
}
