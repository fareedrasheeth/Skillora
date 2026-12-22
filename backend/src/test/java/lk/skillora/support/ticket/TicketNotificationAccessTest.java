package lk.skillora.support.ticket;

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
class TicketNotificationAccessTest {
    private static final String PATH = "/api/v1/support/notifications";
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER", "COMPANY"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketNotificationInbox inbox;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;
    private UUID category;

    @BeforeEach
    void setUp() {
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), category, manager.accountId(), category);
    }

    private String bearer(TicketRequester actor) {
        String token = actor.accountId().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(60)).build());
        return "Bearer " + token;
    }

    private CreatedTicket create(UUID company) {
        return intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Private", "Details", category, company, List.of()));
    }

    private UUID deliver(CreatedTicket ticket, TicketRequester actor) {
        UUID id = jdbc.queryForObject("""
                SELECT id FROM support_notification_outbox WHERE ticket_id = ? AND recipient_account_id = ?
                """, UUID.class, ticket.id(), actor.accountId());
        inbox.deliver(id);
        return id;
    }

    private void hidden(TicketRequester actor, UUID id) throws Exception {
        mvc.perform(get(PATH + "/{id}", id).header("Authorization", bearer(actor)))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("NOTIFICATION_NOT_FOUND"));
        mvc.perform(put(PATH + "/{id}/read", id).header("Authorization", bearer(actor)))
                .andExpect(status().isNotFound());
    }

    @Test
    void onlyTheRecipientCanOpenAndMarkReadEvenWhenAnotherPersonCanOpenTheTicket() throws Exception {
        CreatedTicket ticket = create(null);
        UUID id = deliver(ticket, creator);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        hidden(officer, id);
        hidden(manager, id);
        hidden(creator, UUID.randomUUID());
        mvc.perform(get(PATH + "/{id}", id).header("Authorization", bearer(creator)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.ticketId").value(ticket.id().toString()))
                .andExpect(jsonPath("$.read").value(false)).andExpect(jsonPath("$.kind").value("CREATED"))
                .andExpect(jsonPath("$.recipientAccountId").doesNotExist())
                .andExpect(jsonPath("$.sourceEventId").doesNotExist());
        for (int i = 0; i < 2; i++) {
            mvc.perform(put(PATH + "/{id}/read", id).header("Authorization", bearer(creator)))
                    .andExpect(status().isNoContent());
        }
        mvc.perform(get(PATH).header("Authorization", bearer(creator)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].read").value(true));
    }

    @Test
    void revokedCompanyIsExcludedBeforeCountingAndPaging() throws Exception {
        CreatedTicket personal = create(null);
        deliver(personal, creator);
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(creator.accountId(), company)).thenReturn(true);
        UUID id = deliver(create(company), creator);
        CreatedTicket pending = create(company);
        mvc.perform(get(PATH + "?size=1").header("Authorization", bearer(creator)))
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items.length()").value(1));
        when(memberships.canRepresent(creator.accountId(), company)).thenReturn(false);
        UUID suppressed = deliver(pending, creator);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_notification WHERE id = ?",
                Integer.class, suppressed)).isZero();
        hidden(creator, id);
        mvc.perform(get(PATH + "?size=1").header("Authorization", bearer(creator)))
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].ticketId").value(personal.id().toString()));
        mvc.perform(get(PATH + "?page=1&size=1").header("Authorization", bearer(creator)))
                .andExpect(jsonPath("$.items").isEmpty()).andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void roleLossAndReassignmentRevokeExistingNotificationsAndTicketLinks() throws Exception {
        CreatedTicket ticket = create(null);
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        UUID id = deliver(ticket, officer);
        mvc.perform(get(PATH + "/{id}", id).header("Authorization", bearer(officer))).andExpect(status().isOk());
        hidden(new TicketRequester(officer.accountId(), List.of("CUSTOMER")), id);
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(1L, manager.accountId(), "Handoff"));
        hidden(officer, id);
        hidden(manager, id);
        mvc.perform(get(PATH).header("Authorization", bearer(officer)))
                .andExpect(jsonPath("$.items").isEmpty()).andExpect(jsonPath("$.totalItems").value(0));
        mvc.perform(get("/api/v1/support/tickets/{id}", ticket.id()).header("Authorization", bearer(officer)))
                .andExpect(status().isNotFound());
    }

    @Test
    void missingParticipationHidesInboxEntryAndInvalidPagesAreRejected() throws Exception {
        CreatedTicket ticket = create(null);
        UUID id = deliver(ticket, creator);
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        hidden(creator, id);
        for (String query : List.of("?size=101", "?size=0", "?page=-1", "?page=2147483647")) {
            mvc.perform(get(PATH + query).header("Authorization", bearer(creator))).andExpect(status().isBadRequest());
        }
    }
}
