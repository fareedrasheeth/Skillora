package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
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
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = "support.tickets.reopen-window=7d")
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketLifecycleTest {
    private static final String PATH = "/api/v1/support/tickets/{id}/transitions";
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JsonMapper json;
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
    private TicketLifecycleService lifecycle;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketLifecycleService.ReferralStatus referrals;

    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        authenticate(creator);
        authenticate(officer);
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Question", "Booking issue", category, null, List.of()));
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                officer.accountId(), category);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
    }

    private void authenticate(TicketRequester actor) {
        String token = actor.accountId().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private ResultActions transition(TicketRequester actor, Map<String, ?> body) throws Exception {
        return mvc.perform(post(PATH, ticket.id()).header("Authorization", "Bearer " + actor.accountId())
                .contentType("application/json").content(json.writeValueAsString(body)));
    }

    private void start() throws Exception {
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 1))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));
    }

    private void resolve() throws Exception {
        start();
        transition(officer, Map.of("to", "RESOLVED", "expectedVersion", 2, "resolution", "  Booking restored  "))
                .andExpect(status().isOk()).andExpect(jsonPath("$.resolution").value("Booking restored"));
    }

    @Test
    void creatorReopensClosedTicketAndOfficerResumesWithHistoryIntact() throws Exception {
        resolve();
        transition(officer, Map.of("to", "CLOSED", "expectedVersion", 3))
                .andExpect(status().isOk()).andExpect(jsonPath("$.resolution").value("Booking restored"));
        transition(creator, Map.of("to", "REOPENED", "expectedVersion", 4, "reason", " Still missing "))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REOPENED"))
                .andExpect(jsonPath("$.assigneeId").value(officer.accountId().toString()));
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 5))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(6))
                .andExpect(jsonPath("$.resolution").doesNotExist())
                .andExpect(jsonPath("$.statusHistory.length()").value(7))
                .andExpect(jsonPath("$.statusHistory[6].status").value("IN_PROGRESS"));
        assertThat(jdbc.queryForObject("""
                SELECT reason FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 5
                    AND actor_account_id = ? AND old_value = 'CLOSED' AND new_value = 'REOPENED'
                """, String.class, ticket.id(), creator.accountId())).isEqualTo("Still missing");
        assertThat(jdbc.queryForObject("""
                SELECT resolution_summary FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 3
                """, String.class, ticket.id())).isEqualTo("Booking restored");
    }

    @Test
    void officerCanReopenResolvedTicketWithReason() throws Exception {
        resolve();
        transition(officer, Map.of("to", "REOPENED", "expectedVersion", 3, "reason", "  "))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.reason").exists());
        transition(officer, Map.of("to", "REOPENED", "expectedVersion", 3, "reason", "New evidence"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("REOPENED"));
    }

    @Test
    void closingDoesNotExtendTheReopeningPeriod() throws Exception {
        resolve();
        jdbc.update("""
                UPDATE support_ticket_event SET occurred_at = ? WHERE ticket_id = ? AND new_value = 'RESOLVED'
                """, OffsetDateTime.now(ZoneOffset.UTC).minusDays(8), ticket.id());
        transition(officer, Map.of("to", "CLOSED", "expectedVersion", 3)).andExpect(status().isOk());
        transition(creator, Map.of("to", "REOPENED", "expectedVersion", 4, "reason", "Still missing"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TICKET_TRANSITION"));
    }

    @Test
    void onlyAssigneeCanStartAndOnlyParticipantsCanReopen() throws Exception {
        transition(creator, Map.of("to", "IN_PROGRESS", "expectedVersion", 1)).andExpect(status().isForbidden());
        resolve();
        TicketRequester other = new TicketRequester(UUID.randomUUID(), officer.roles());
        authenticate(other);
        transition(other, Map.of("to", "REOPENED", "expectedVersion", 3, "reason", "New evidence"))
                .andExpect(status().isNotFound());
        transition(creator, Map.of("to", "CLOSED", "expectedVersion", 3)).andExpect(status().isForbidden());
    }

    @Test
    void rejectsSkippedStepsStaleRequestsAndMissingSummaryWithoutWritingEvents() throws Exception {
        transition(officer, Map.of("to", "CLOSED", "expectedVersion", 1))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TICKET_TRANSITION"));
        start();
        transition(officer, Map.of("to", "RESOLVED", "expectedVersion", 1, "resolution", "Done"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_TICKET"));
        transition(officer, Map.of("to", "RESOLVED", "expectedVersion", 2, "resolution", "  "))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.resolution").exists());
        assertThat(jdbc.queryForList("""
                SELECT new_value FROM support_ticket_event WHERE ticket_id = ? AND kind = 'STATUS_CHANGED'
                ORDER BY event_sequence
                """, String.class, ticket.id())).containsExactly("ASSIGNED", "IN_PROGRESS");
    }

    @ParameterizedTest
    @ValueSource(strings = {"WAITING_FOR_USER", "REFERRED_TO_ADMIN", "ASSIGNED", "IN_PROGRESS"})
    void statusRequestCannotReplaceWorkflowActionsOrRepeatCurrentStatus(String to) throws Exception {
        start();
        transition(officer, Map.of("to", to, "expectedVersion", 2, "reason", "Request"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TICKET_TRANSITION"));
    }

    @Test
    void rejectsMalformedRequestsAndClientSuppliedPermissions() throws Exception {
        transition(officer, Map.of("to", "IN_PROGRESS")).andExpect(status().isBadRequest());
        transition(officer, Map.of("to", 2, "expectedVersion", 1)).andExpect(status().isBadRequest());
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 1, "returned", true))
                .andExpect(status().isBadRequest());
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 1, "resolution", "Done"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void waitingEndsOnCreatorReplyOrOfficerResumeWithReason() throws Exception {
        start();
        assertThatThrownBy(() -> lifecycle.informationRequested(officer, ticket.id(), 2, " "))
                .isInstanceOf(TicketIntakeException.class);
        lifecycle.informationRequested(officer, ticket.id(), 2, "Which booking?");
        transition(creator, Map.of("to", "IN_PROGRESS", "expectedVersion", 3)).andExpect(status().isForbidden());
        lifecycle.creatorReplied(creator, ticket.id(), 3);
        lifecycle.informationRequested(officer, ticket.id(), 4, "Which date?");
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 5))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.reason").exists());
        transition(officer, Map.of("to", "IN_PROGRESS", "expectedVersion", 5, "reason", "Found the date"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(6));
        assertThat(jdbc.queryForList("""
                SELECT reason FROM support_ticket_event WHERE ticket_id = ? AND new_value = 'WAITING_FOR_USER'
                """, String.class, ticket.id())).containsExactly(null, null);
    }

    @Test
    void referralRequiresRecordedReturnOrDispositionBeforeOfficerResumes() throws Exception {
        start();
        lifecycle.referralCreated(officer, ticket.id(), 2, "Needs review");
        Map<String, ?> resume = Map.of("to", "IN_PROGRESS", "expectedVersion", 3);
        transition(officer, resume).andExpect(status().isConflict());
        when(referrals.currentReferralReturnedOrDecided(ticket.id())).thenReturn(true);
        transition(officer, Map.of("to", "RESOLVED", "expectedVersion", 3, "resolution", "Reviewed"))
                .andExpect(status().isConflict());
        transition(officer, resume).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(4));
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void simultaneousStartsProduceOneStatusEventAndOneConflict() throws Exception {
        CyclicBarrier loaded = new CyclicBarrier(2);
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = workers.submit(() -> startConcurrently(loaded));
            var second = workers.submit(() -> startConcurrently(loaded));
            assertThat(List.of(first.get(20, TimeUnit.SECONDS), second.get(20, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder("IN_PROGRESS", "STALE_TICKET");
            assertThat(jdbc.queryForList("""
                    SELECT new_value FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 2
                    """, String.class, ticket.id())).containsExactly("IN_PROGRESS");
        } finally {
            jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
            jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
            jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
            jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id = ?", officer.accountId());
        }
    }

    private String startConcurrently(CyclicBarrier loaded) {
        try {
            return transactions.execute(tx -> {
                SupportTicket snapshot = entities.find(SupportTicket.class, ticket.id());
                try {
                    loaded.await(10, TimeUnit.SECONDS);
                } catch (Exception error) {
                    throw new AssertionError(error);
                }
                TicketTransition request = new TicketTransition(TicketStatus.IN_PROGRESS, snapshot.getVersion(), null, null);
                return lifecycle.transition(officer, ticket.id(), request).status().name();
            });
        } catch (TicketIntakeException error) {
            return error.code;
        }
    }
}
