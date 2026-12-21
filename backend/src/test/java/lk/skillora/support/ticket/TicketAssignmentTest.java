package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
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

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketAssignmentTest {
    private static final String PATH = "/api/v1/support/tickets/{id}";
    private final UUID manager = UUID.randomUUID();
    private final UUID first = UUID.randomUUID();
    private final UUID second = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager entities;
    @MockitoBean
    private JwtDecoder decoder;

    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Private subject", "Booking details", category, null, List.of()));
        for (UUID officer : List.of(manager, first, second)) {
            when(decoder.decode(officer.toString())).thenReturn(Jwt.withTokenValue(officer.toString())
                    .header("alg", "RS256").subject(officer.toString())
                    .claim("roles", List.of("CUSTOMER_SUPPORT_OFFICER"))
                    .expiresAt(Instant.now().plusSeconds(60)).build());
            jdbc.update("""
                    INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                    VALUES (?, ?, ?)
                    """, officer, category, officer.equals(manager));
        }
    }

    private ResultActions assign(UUID actor, UUID target, long version) throws Exception {
        return mvc.perform(put(PATH + "/assignment", ticket.id())
                .header("Authorization", "Bearer " + actor).contentType("application/json")
                .content("""
                        {"officerId":"%s","expectedVersion":%d,"reason":"Shift change"}
                        """.formatted(target, version)));
    }

    private ResultActions detail(UUID officer) throws Exception {
        return mvc.perform(get(PATH, ticket.id()).header("Authorization", "Bearer " + officer));
    }

    @Test
    void initialAssignmentDoesNotGrantManagerPrivateAccess() throws Exception {
        assign(manager, first, 0).andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeId").value(first.toString()))
                .andExpect(jsonPath("$.status").value("ASSIGNED"))
                .andExpect(jsonPath("$.version").value(1))
                .andExpect(jsonPath("$.activityHistory").doesNotExist())
                .andExpect(jsonPath("$.subject").doesNotExist())
                .andExpect(jsonPath("$.conversationId").doesNotExist());
        detail(manager).andExpect(status().isNotFound());
        detail(first).andExpect(status().isOk()).andExpect(jsonPath("$.statusHistory[1].status").value("ASSIGNED"));
    }

    @ParameterizedTest
    @EnumSource(value = TicketStatus.class, names = {
            "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER", "REFERRED_TO_ADMIN", "REOPENED"
    })
    void transfersActiveWorkWithoutChangingStatus(TicketStatus current) throws Exception {
        assign(manager, first, 0).andExpect(status().isOk());
        jdbc.update("UPDATE support_ticket SET status = ? WHERE id = ?", current.name(), ticket.id());
        entities.clear();
        assign(manager, second, 1).andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeId").value(second.toString()))
                .andExpect(jsonPath("$.status").value(current.name()))
                .andExpect(jsonPath("$.version").value(2));
        detail(first).andExpect(status().isNotFound());
        detail(second).andExpect(status().isOk())
                .andExpect(jsonPath("$.activityHistory[3].kind").value("ASSIGNMENT_CHANGED"))
                .andExpect(jsonPath("$.activityHistory[3].actorId").value(manager.toString()))
                .andExpect(jsonPath("$.activityHistory[3].oldValue").value(first.toString()))
                .andExpect(jsonPath("$.activityHistory[3].newValue").value(second.toString()));

        assertThat(jdbc.queryForList("""
                SELECT account_id FROM conversation_participant WHERE conversation_id = ?
                """, UUID.class, ticket.conversationId())).containsExactlyInAnyOrder(ticket.creatorId(), second);
        assertThat(jdbc.queryForList("""
                SELECT kind FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 2
                """, String.class, ticket.id())).containsExactly("ASSIGNMENT_CHANGED");
        assertThat(jdbc.queryForObject("""
                SELECT actor_account_id FROM support_ticket_event WHERE ticket_id = ? AND ticket_version = 2
                    AND old_value = ? AND new_value = ? AND reason = 'Shift change'
                """, UUID.class, ticket.id(), first.toString(), second.toString())).isEqualTo(manager);
    }

    @Test
    void managerMustExplicitlyRequestATransferToThemselves() throws Exception {
        assign(manager, first, 0).andExpect(status().isOk());
        mvc.perform(put(PATH + "/assignment", ticket.id()).header("Authorization", "Bearer " + manager)
                        .contentType("application/json").content("{\"expectedVersion\":1}"))
                .andExpect(status().isConflict());
        assign(manager, manager, 1).andExpect(status().isOk())
                .andExpect(jsonPath("$.assigneeId").value(manager.toString()))
                .andExpect(jsonPath("$.conversationId").value(ticket.conversationId().toString()));
        detail(first).andExpect(status().isNotFound());
    }

    @Test
    void cannotUseAnotherCategoryManagementGrantOrTakeOverAnAssignment() throws Exception {
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                SELECT ?, id, TRUE FROM ticket_category WHERE name = 'Verification'
                """, first);
        assign(first, second, 0).andExpect(status().isForbidden());
        assign(manager, second, 0).andExpect(status().isOk());
        assign(first, first, 1).andExpect(status().isForbidden());
        assign(second, first, 1).andExpect(status().isForbidden());
        detail(second).andExpect(status().isOk());
    }

    @Test
    void rejectsMissingOrInactiveOfficersWithoutChangingTheTicket() throws Exception {
        assign(manager, UUID.randomUUID(), 0).andExpect(status().isBadRequest());
        jdbc.update("UPDATE support_queue_access SET active = FALSE WHERE officer_account_id = ?", first);
        assign(manager, first, 0).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.officerId").exists());
        assign(manager, second, 0).andExpect(status().isOk());
    }

    @Test
    void staleAndRedundantTransfersLeaveAssignmentAndHistoryIntact() throws Exception {
        assign(manager, first, 0).andExpect(status().isOk());
        assign(manager, second, 0).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ASSIGNMENT_CONFLICT"));
        assign(manager, first, 1).andExpect(status().isConflict());
        detail(first).andExpect(status().isOk()).andExpect(jsonPath("$.version").value(1));
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM support_ticket_event WHERE ticket_id = ? AND kind = 'ASSIGNMENT_CHANGED'
                """, Integer.class, ticket.id())).isOne();
    }

    @ParameterizedTest
    @EnumSource(value = TicketStatus.class, names = {"RESOLVED", "CLOSED"})
    void rejectsFinishedTickets(TicketStatus current) throws Exception {
        assign(manager, first, 0).andExpect(status().isOk());
        jdbc.update("UPDATE support_ticket SET status = ?, resolution_summary = 'Done' WHERE id = ?",
                current.name(), ticket.id());
        entities.clear();
        assign(manager, second, 1).andExpect(status().isConflict());
        detail(first).andExpect(status().isOk());
    }
}
