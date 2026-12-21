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

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketClaimTest {
    private static final String PATH = "/api/v1/support/tickets/{id}/assignment";
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final UUID officer = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager entities;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TransactionTemplate transactions;
    @MockitoBean
    private JwtDecoder decoder;

    private UUID category;
    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        authenticate(OFFICER);
        TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Help", "Booking issue", category, null, List.of()));
    }

    private void authenticate(String role) {
        when(decoder.decode("test-token")).thenReturn(Jwt.withTokenValue("test-token")
                .header("alg", "RS256").subject(officer.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private void grant(UUID account, UUID categoryId) {
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                account, categoryId);
    }

    private ResultActions claim(String body) throws Exception {
        return mvc.perform(put(PATH, ticket.id()).header("Authorization", "Bearer test-token")
                .contentType("application/json").content(body));
    }

    @Test
    void claimsOpenTicketAndReturnsUpdatedHistory() throws Exception {
        grant(officer, category);
        claim("""
                {"expectedVersion":0,"reason":"Available to help"}
                """).andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeId").value(officer.toString()))
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.statusHistory[1].status").value("ASSIGNED"))
                .andExpect(jsonPath("$.statusHistory[1].reason").doesNotExist());
        assertThat(jdbc.queryForObject("""
                SELECT reason FROM support_ticket_event WHERE ticket_id = ? AND kind = 'ASSIGNMENT_CHANGED'
                """, String.class, ticket.id())).isEqualTo("Available to help");
        claim("{\"expectedVersion\":1}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ASSIGNMENT_CONFLICT"));
    }

    @Test
    void claimsUnassignedReopenedTicketWithoutDuplicatingConversationMembership() throws Exception {
        grant(officer, category);
        jdbc.update("UPDATE support_ticket SET status = 'REOPENED', version = 5 WHERE id = ?", ticket.id());
        jdbc.update("INSERT INTO conversation_participant (conversation_id, account_id) VALUES (?, ?)",
                ticket.conversationId(), officer);
        entities.clear();
        claim("{\"expectedVersion\":5}").andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.version").value(6));
    }

    @Test
    void cannotTakeOverAReopenedTicketThatStillHasAnOfficer() throws Exception {
        grant(officer, category);
        UUID owner = UUID.randomUUID();
        jdbc.update("UPDATE support_ticket SET status = 'REOPENED', assigned_officer_id = ? WHERE id = ?",
                owner, ticket.id());
        entities.clear();
        claim("{\"expectedVersion\":0}").andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT assigned_officer_id FROM support_ticket WHERE id = ?",
                UUID.class, ticket.id())).isEqualTo(owner);
    }

    @Test
    void staleVersionAndInvalidStateCannotClaim() throws Exception {
        grant(officer, category);
        jdbc.update("UPDATE support_ticket SET version = 1 WHERE id = ?", ticket.id());
        entities.clear();
        claim("{\"expectedVersion\":0}").andExpect(status().isConflict());
        jdbc.update("UPDATE support_ticket SET status = 'IN_PROGRESS' WHERE id = ?", ticket.id());
        entities.clear();
        claim("{\"expectedVersion\":1}").andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT assigned_officer_id FROM support_ticket WHERE id = ?",
                UUID.class, ticket.id())).isNull();
    }

    @Test
    void requiresOfficerRoleAndCurrentCategoryGrant() throws Exception {
        String body = "{\"expectedVersion\":0}";
        mvc.perform(put(PATH, ticket.id()).contentType("application/json").content(body))
                .andExpect(status().isUnauthorized());
        claim(body).andExpect(status().isForbidden());
        grant(officer, jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Verification'", UUID.class));
        claim(body).andExpect(status().isNotFound());
        grant(officer, category);
        authenticate("CUSTOMER");
        claim(body).andExpect(status().isForbidden());
    }

    @Test
    void cannotClaimForAnotherOfficer() throws Exception {
        grant(officer, category);
        claim("""
                {"expectedVersion":0,"officerId":"%s"}
                """.formatted(UUID.randomUUID())).andExpect(status().isForbidden());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"expectedVersion\":-1}", "{\"expectedVersion\":0,\"status\":\"CLOSED\"}"})
    void rejectsInvalidClaim(String body) throws Exception {
        grant(officer, category);
        claim(body).andExpect(status().isBadRequest());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void simultaneousClaimsHaveOneWinnerAndOneConflict() throws Exception {
        UUID other = UUID.randomUUID();
        CyclicBarrier bothLoaded = new CyclicBarrier(2);
        try (var workers = Executors.newVirtualThreadPerTaskExecutor()) {
            grant(officer, category);
            grant(other, category);
            var first = workers.submit(() -> compete(officer, bothLoaded));
            var second = workers.submit(() -> compete(other, bothLoaded));
            String firstResult = first.get(20, TimeUnit.SECONDS);
            String secondResult = second.get(20, TimeUnit.SECONDS);
            assertThat(List.of(firstResult, secondResult)).containsExactlyInAnyOrder("ASSIGNED", "ASSIGNMENT_CONFLICT");
            UUID winner = firstResult.equals("ASSIGNED") ? officer : other;
            assertThat(jdbc.queryForObject("""
                    SELECT assigned_officer_id FROM support_ticket WHERE id = ? AND version = 1 AND status = 'ASSIGNED'
                    """, UUID.class, ticket.id())).isEqualTo(winner);
            assertThat(jdbc.queryForList("""
                    SELECT actor_account_id FROM support_ticket_event
                    WHERE ticket_id = ? AND kind = 'ASSIGNMENT_CHANGED'
                    """, UUID.class, ticket.id())).containsExactly(winner);
            assertThat(jdbc.queryForList("""
                    SELECT kind FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 1
                    ORDER BY event_sequence
                    """, String.class, ticket.id())).containsExactly("ASSIGNMENT_CHANGED", "STATUS_CHANGED");
            assertThat(jdbc.queryForList("""
                    SELECT account_id FROM conversation_participant WHERE conversation_id = ?
                    """, UUID.class, ticket.conversationId())).containsExactlyInAnyOrder(ticket.creatorId(), winner);
        } finally {
            // Independent transactions commit outside the usual test rollback.
            jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
            jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
            jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", ticket.creatorId());
            jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id IN (?, ?)", officer, other);
        }
    }

    private String compete(UUID account, CyclicBarrier bothLoaded) {
        try {
            return transactions.execute(transaction -> {
                // Both persistence contexts must see the same open version before either writes.
                SupportTicket snapshot = entities.find(SupportTicket.class, ticket.id());
                try {
                    bothLoaded.await(10, TimeUnit.SECONDS);
                } catch (Exception error) {
                    throw new AssertionError("Both claimants must reach the barrier", error);
                }
                TicketRequester actor = new TicketRequester(account, List.of(OFFICER));
                AssignmentUpdate request = new AssignmentUpdate(snapshot.getVersion(), null, null);
                return assignments.assign(actor, ticket.id(), request).status().name();
            });
        } catch (TicketIntakeException error) {
            assertThat(error.status.value()).isEqualTo(409);
            return error.code;
        }
    }
}
