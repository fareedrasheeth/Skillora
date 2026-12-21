package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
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
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketTriageTest {
    private static final String PATH = "/api/v1/support/tickets/{id}";
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final UUID manager = UUID.randomUUID();
    private final UUID officer = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager entities;
    @Autowired
    private JsonMapper json;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @MockitoBean
    private JwtDecoder decoder;

    private CreatedTicket ticket;
    private UUID destination;

    @BeforeEach
    void setUp() {
        UUID source = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        destination = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Verification'", UUID.class);
        TicketRequester customer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
        ticket = intake.create(customer, UUID.randomUUID().toString(),
                new TicketCreate("Question", "Private details", source, null, List.of()));
        authenticate(manager, OFFICER);
        authenticate(officer, OFFICER);
        authenticate(ticket.creatorId(), "CUSTOMER");
        grant(manager, source, true);
        grant(officer, source, false);
    }

    private void authenticate(UUID account, String role) {
        when(decoder.decode(account.toString())).thenReturn(Jwt.withTokenValue(account.toString())
                .header("alg", "RS256").subject(account.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private void grant(UUID account, UUID category, boolean manage) {
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, ?)
                """, account, category, manage);
    }

    private void claim() {
        assignments.assign(new TicketRequester(officer, List.of(OFFICER)), ticket.id(),
                new AssignmentUpdate(0L, null, null));
    }

    private ResultActions update(UUID actor, Map<String, ?> fields) throws Exception {
        return mvc.perform(patch(PATH, ticket.id()).header("Authorization", "Bearer " + actor)
                .contentType("application/json").content(json.writeValueAsString(fields)));
    }

    @Test
    void assigneeChangesBothFieldsWithOneVersionAndTwoOrderedEvents() throws Exception {
        claim();
        grant(officer, destination, false);
        update(officer, Map.of("expectedVersion", 1, "priority", "URGENT", "categoryId", destination,
                "reason", "Verification deadline"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.version").value(2))
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.assigneeId").value(officer.toString()))
                .andExpect(jsonPath("$.priority").value("URGENT"))
                .andExpect(jsonPath("$.categoryId").value(destination.toString()))
                .andExpect(jsonPath("$.description").value("Private details"))
                .andExpect(jsonPath("$.statusHistory.length()").value(2));

        var events = jdbc.queryForList("""
                SELECT kind, old_value, new_value, request_id FROM support_ticket_event
                WHERE ticket_id = ? AND ticket_version = 2 AND actor_account_id = ?
                    AND reason = 'Verification deadline' ORDER BY event_sequence
                """, ticket.id(), officer);
        assertThat(events).hasSize(2);
        assertThat(events.getFirst()).containsEntry("kind", "PRIORITY_CHANGED")
                .containsEntry("old_value", "MEDIUM").containsEntry("new_value", "URGENT");
        assertThat(events.getLast()).containsEntry("kind", "CATEGORY_CHANGED")
                .containsEntry("old_value", ticket.categoryId().toString())
                .containsEntry("new_value", destination.toString())
                .containsEntry("request_id", events.getFirst().get("request_id"));
    }

    @Test
    void managerChangesOnlyPriorityWithoutClaimingOrReadingPrivateData() throws Exception {
        update(manager, Map.of("expectedVersion", 0, "priority", "LOW"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.priority").value("LOW"))
                .andExpect(jsonPath("$.categoryId").value(ticket.categoryId().toString()))
                .andExpect(jsonPath("$.assigneeId").doesNotExist())
                .andExpect(jsonPath("$.description").doesNotExist())
                .andExpect(jsonPath("$.conversationId").doesNotExist());
        assertThat(jdbc.queryForList("SELECT kind FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 1",
                String.class, ticket.id())).containsExactly("PRIORITY_CHANGED");
    }

    @Test
    void assigneeCannotMoveWorkOutsideTheirEligibleQueues() throws Exception {
        claim();
        var change = Map.of("expectedVersion", 1, "categoryId", destination, "priority", "HIGH");
        update(officer, change).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        assertThat(jdbc.queryForObject("SELECT priority FROM support_ticket WHERE id = ? AND version = 1",
                String.class, ticket.id())).isEqualTo("MEDIUM");
    }

    @Test
    void categoryTransferRequiresBothManagementAndAssigneeEligibility() throws Exception {
        claim();
        var change = Map.of("expectedVersion", 1, "categoryId", destination);
        update(manager, change).andExpect(status().isForbidden());
        grant(manager, destination, true);
        update(manager, change).andExpect(status().isBadRequest());
        grant(officer, destination, false);
        update(manager, change).andExpect(status().isOk())
                .andExpect(jsonPath("$.categoryId").value(destination.toString()))
                .andExpect(jsonPath("$.priority").value("MEDIUM"))
                .andExpect(jsonPath("$.assigneeId").value(officer.toString()));
    }

    @Test
    void rejectsUnauthorisedEditsEvenWithQueueVisibility() throws Exception {
        var change = Map.of("expectedVersion", 0, "priority", "HIGH");
        mvc.perform(patch(PATH, ticket.id()).contentType("application/json").content(json.writeValueAsString(change)))
                .andExpect(status().isUnauthorized());
        update(ticket.creatorId(), change).andExpect(status().isForbidden());
        update(officer, change).andExpect(status().isForbidden());
        jdbc.update("UPDATE support_queue_access SET active = FALSE WHERE officer_account_id = ?", manager);
        update(manager, change).andExpect(status().isNotFound());
    }

    @Test
    void invalidCategoryDoesNotPartiallyApplyPriority() throws Exception {
        grant(manager, destination, true);
        jdbc.update("UPDATE ticket_category SET active = FALSE WHERE id = ?", destination);
        entities.clear();
        for (UUID category : List.of(destination, UUID.randomUUID())) {
            update(manager, Map.of("expectedVersion", 0, "priority", "HIGH", "categoryId", category))
                    .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        }
        assertThat(jdbc.queryForObject("SELECT priority FROM support_ticket WHERE id = ? AND version = 0",
                String.class, ticket.id())).isEqualTo("MEDIUM");
    }

    @Test
    void staleEditCannotOverwriteANewerPriority() throws Exception {
        update(manager, Map.of("expectedVersion", 0, "priority", "HIGH")).andExpect(status().isOk());
        update(manager, Map.of("expectedVersion", 0, "priority", "LOW"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_TICKET"));
        assertThat(jdbc.queryForObject("SELECT priority FROM support_ticket WHERE id = ? AND version = 1",
                String.class, ticket.id())).isEqualTo("HIGH");
    }

    @ParameterizedTest
    @EnumSource(value = TicketStatus.class, names = {"RESOLVED", "CLOSED"})
    void cannotTriageFinishedTickets(TicketStatus status) throws Exception {
        jdbc.update("UPDATE support_ticket SET status = ?, resolution_summary = 'Done' WHERE id = ?",
                status.name(), ticket.id());
        entities.clear();
        update(manager, Map.of("expectedVersion", 0, "priority", "HIGH"))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_TICKET_STATE"));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"expectedVersion\":0}", "{\"priority\":\"HIGH\"}",
            "{\"expectedVersion\":-1,\"priority\":\"HIGH\"}", "{\"expectedVersion\":0,\"priority\":\"MEDIUM\"}",
            "{\"expectedVersion\":0,\"priority\":\"CRITICAL\"}", "{\"expectedVersion\":0,\"priority\":3}",
            "{\"expectedVersion\":0,\"priority\":\"3\"}", "{\"expectedVersion\":0,\"status\":\"CLOSED\"}"})
    void rejectsInvalidOrUnchangedEdits(String body) throws Exception {
        mvc.perform(patch(PATH, ticket.id()).header("Authorization", "Bearer " + manager)
                        .contentType("application/json").content(body))
                .andExpect(status().isBadRequest());
    }
}
