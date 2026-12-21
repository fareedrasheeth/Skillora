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
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketQueryTest {
    private static final String TICKETS = "/api/v1/support/tickets";
    private final UUID account = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private EntityManager entities;
    @Autowired
    private TicketIntakeService intake;

    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;
    @MockitoBean
    private TicketIntakeAccess.SupportUploads uploads;

    private UUID category;

    @BeforeEach
    void setUp() {
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        authenticate(account, "CUSTOMER");
    }

    private void authenticate(UUID actor, String... roles) {
        when(decoder.decode("test-token")).thenReturn(Jwt.withTokenValue("test-token")
                .header("alg", "RS256").subject(actor.toString()).claim("roles", List.of(roles))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private CreatedTicket create(UUID owner, String subject, UUID companyId) {
        String role = companyId == null ? "CUSTOMER" : "COMPANY";
        TicketCreate request = new TicketCreate(subject, "Private text", category, companyId, List.of());
        return intake.create(new TicketRequester(owner, List.of(role)), UUID.randomUUID().toString(), request);
    }

    private ResultActions read(String suffix) throws Exception {
        return mvc.perform(get(TICKETS + suffix).header("Authorization", "Bearer test-token"));
    }

    @Test
    void listsOnlyOwnSummariesAndDoesNotAcceptAnOwnerOverride() throws Exception {
        UUID other = UUID.randomUUID();
        create(other, "Someone else's ticket", null);
        CreatedTicket mine = create(account, "My booking", null);
        read("?creatorId=" + other).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].id").value(mine.id().toString()))
                .andExpect(jsonPath("$.items[0].description").doesNotExist())
                .andExpect(jsonPath("$.items[0].conversationId").doesNotExist());
    }

    @Test
    void appliesFiltersBeforePagingAndSortsTiesById() throws Exception {
        create(account, "Calendar", null);
        create(account, "CALENDAR reminder", null);
        create(account, "Private text is only in the description of the other tickets", null);
        jdbc.update("UPDATE support_ticket SET updated_at = CURRENT_TIMESTAMP WHERE creator_account_id = ?", account);
        List<UUID> ids = jdbc.queryForList("""
                SELECT id FROM support_ticket WHERE creator_account_id = ? AND LOWER(subject) LIKE 'calendar%'
                ORDER BY id
                """, UUID.class, account);
        String query = "?scope=mine&priority=MEDIUM&status=OPEN&categoryId=" + category + "&q=Calendar&size=1";
        read(query + "&page=1").andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].id").value(ids.get(1).toString()));
        read(query + "&page=2").andExpect(jsonPath("$.items").isEmpty());
        read("?status=CLOSED").andExpect(jsonPath("$.totalItems").value(0));
        read("?priority=HIGH").andExpect(jsonPath("$.totalItems").value(0));
        read("?categoryId=" + UUID.randomUUID()).andExpect(jsonPath("$.totalItems").value(0));
        read("?q=Private").andExpect(jsonPath("$.totalItems").value(1));
    }

    @Test
    void returnsCurrentValuesAndOnlyPublicStatusHistory() throws Exception {
        UUID ticket = create(account, "Missing booking", null).id();
        UUID file = UUID.randomUUID();
        jdbc.update("INSERT INTO support_ticket_attachment (ticket_id, file_id) VALUES (?, ?)", ticket, file);
        jdbc.update("""
                UPDATE support_ticket SET status = 'RESOLVED', version = 4, resolution_summary = 'Found'
                WHERE id = ?
                """, ticket);
        jdbc.update("""
                INSERT INTO support_ticket_event (id, ticket_id, actor_account_id, request_id, ticket_version,
                    event_sequence, kind, new_value, reason, occurred_at)
                VALUES (?, ?, ?, ?, 4, 2, 'STATUS_CHANGED', 'RESOLVED', 'Internal note', CURRENT_TIMESTAMP)
                """, UUID.randomUUID(), ticket, UUID.randomUUID(), UUID.randomUUID());
        entities.clear();
        read("/" + ticket).andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("RESOLVED"))
                .andExpect(jsonPath("$.version").value(4))
                .andExpect(jsonPath("$.resolution").value("Found"))
                .andExpect(jsonPath("$.fileIds[0]").value(file.toString()))
                .andExpect(jsonPath("$.statusHistory[0].status").value("OPEN"))
                .andExpect(jsonPath("$.statusHistory[1].status").value("RESOLVED"))
                .andExpect(jsonPath("$.statusHistory[1].reason").doesNotExist())
                .andExpect(jsonPath("$.statusHistory[1].actorAccountId").doesNotExist());
    }

    @Test
    void givesTheSameNotFoundErrorForMissingAndForeignTickets() throws Exception {
        UUID other = create(UUID.randomUUID(), "Other", null).id();
        for (UUID id : List.of(other, UUID.randomUUID())) {
            read("/" + id).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("TICKET_NOT_FOUND"))
                    .andExpect(jsonPath("$.requestId").exists());
        }
    }

    @Test
    void membershipRevocationRemovesCompanyDetailsAndTotalsButKeepsPersonalTickets() throws Exception {
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(account, company)).thenReturn(true);
        UUID ticket = create(account, "Company profile", company).id();
        create(account, "Personal request", null);
        authenticate(account, "PROFESSIONAL", "COMPANY");
        read("").andExpect(jsonPath("$.totalItems").value(2));
        read("/" + ticket).andExpect(status().isOk());
        when(memberships.canRepresent(account, company)).thenReturn(false);
        read("").andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].subject").value("Personal request"));
        read("/" + ticket).andExpect(status().isNotFound());
    }

    @Test
    void onlyTheCurrentlyAssignedOfficerCanReadDetails() throws Exception {
        UUID ticket = create(account, "Missing booking", null).id();
        UUID officer = UUID.randomUUID();
        authenticate(officer, "CUSTOMER_SUPPORT_OFFICER");
        read("").andExpect(status().isForbidden());
        read("/" + ticket).andExpect(status().isNotFound());
        jdbc.update("UPDATE support_ticket SET assigned_officer_id = ? WHERE id = ?", officer, ticket);
        entities.clear();
        read("/" + ticket).andExpect(status().isOk());
        jdbc.update("UPDATE support_ticket SET assigned_officer_id = ? WHERE id = ?", UUID.randomUUID(), ticket);
        entities.clear();
        read("/" + ticket).andExpect(status().isNotFound());
    }

    @ParameterizedTest
    @ValueSource(strings = {"/bad-id", "?page=-1", "?size=0", "?size=101", "?scope=queue",
            "?priority=INVALID", "?status=UNKNOWN", "?categoryId=abc", "?page=2147483647"})
    void rejectsInvalidParameters(String suffix) throws Exception {
        read(suffix).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("VALIDATION_ERROR"));
    }

    @Test
    void requiresAuthenticationForBothReads() throws Exception {
        mvc.perform(get(TICKETS)).andExpect(status().isUnauthorized());
        mvc.perform(get(TICKETS + "/" + UUID.randomUUID())).andExpect(status().isUnauthorized());
    }
}
