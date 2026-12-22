package lk.skillora.support.ticket;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketIntakeTest {
    private static final String TICKETS = "/api/v1/support/tickets";
    private final UUID account = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private JsonMapper json;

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

    private void authenticate(UUID actor, String role) {
        when(decoder.decode("test-token")).thenReturn(Jwt.withTokenValue("test-token")
                .header("alg", "RS256").subject(actor.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private TicketCreate request() {
        return new TicketCreate("  Calendar  ", "  Missing appointment  ", category, null, List.of());
    }

    private ResultActions submit(String key, TicketCreate body) throws Exception {
        return mvc.perform(post(TICKETS).header("Authorization", "Bearer test-token")
                .header("Idempotency-Key", key).contentType("application/json")
                .content(json.writeValueAsString(body)));
    }

    @ParameterizedTest
    @ValueSource(strings = {"CUSTOMER", "PROFESSIONAL"})
    void createsTicketConversationAndInitialEvent(String role) throws Exception {
        authenticate(account, role);
        String result = submit("create", request()).andExpect(status().isCreated())
                .andExpect(jsonPath("$.creatorId").value(account.toString()))
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andExpect(jsonPath("$.priority").value("MEDIUM"))
                .andExpect(jsonPath("$.statusHistory[0].status").value("OPEN"))
                .andReturn().getResponse().getContentAsString();

        CreatedTicket ticket = json.readValue(result, CreatedTicket.class);
        assertThat(jdbc.queryForObject("""
                SELECT count(*) FROM support_ticket t
                JOIN conversation c ON c.id = t.conversation_id
                JOIN conversation_participant p ON p.conversation_id = c.id
                JOIN support_ticket_event e ON e.ticket_id = t.id
                WHERE t.id = ? AND c.purpose = 'SUPPORT' AND p.account_id = ?
                   AND e.actor_account_id = ? AND e.kind = 'CREATED'
                """, Integer.class, ticket.id(), account, account)).isOne();
    }

    @Test
    void rejectsInvalidFieldsAndMissingKey() throws Exception {
        submit("bad", new TicketCreate(" ", "\n", null, null, null))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.subject").exists())
                .andExpect(jsonPath("$.fieldErrors.description").exists())
                .andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        mvc.perform(post(TICKETS).header("Authorization", "Bearer test-token")
                .contentType("application/json").content(json.writeValueAsString(request())))
                .andExpect(status().isBadRequest());
    }

    @Test
    void rejectsServerControlledFieldsAndInvalidAttachments() throws Exception {
        String body = """
                {"subject":"Help","description":"Missing appointment","categoryId":"%s","priority":"URGENT"}
                """.formatted(category);
        mvc.perform(post(TICKETS).header("Authorization", "Bearer test-token")
                .header("Idempotency-Key", "override").contentType("application/json").content(body))
                .andExpect(status().isBadRequest());
        UUID file = UUID.randomUUID();
        submit("duplicate", new TicketCreate("Help", "Details", category, null, List.of(file, file)))
                .andExpect(status().isBadRequest());
        submit("unverified", new TicketCreate("Help", "Details", category, null, List.of(file)))
                .andExpect(status().isForbidden());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void failedSubmissionReleasesItsIdempotencyKey() throws Exception {
        category = UUID.randomUUID();
        submit("invalid", request()).andExpect(status().isBadRequest());
        assertThat(jdbc.queryForObject("SELECT count(*) FROM ticket_creation_request WHERE account_id = ?",
                Integer.class, account)).isZero();
    }

    @Test
    void rejectsMissingOrInactiveCategoriesAndHidesInactiveOptions() throws Exception {
        jdbc.update("UPDATE ticket_category SET active = FALSE WHERE id = ?", category);
        mvc.perform(get("/api/v1/support/ticket-categories").header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$[?(@.name == 'Other')]").isEmpty())
                .andExpect(jsonPath("$[0].id").exists());
        submit("disabled", request()).andExpect(status().isBadRequest());
        category = UUID.randomUUID();
        submit("unknown", request()).andExpect(status().isBadRequest());
    }

    @Test
    void rejectsAnonymousAndOfficerSubmissions() throws Exception {
        mvc.perform(post(TICKETS).contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.code").value("UNAUTHORIZED"));
        authenticate(account, "CUSTOMER_SUPPORT_OFFICER");
        submit("officer", request()).andExpect(status().isForbidden());
    }

    @Test
    void rejectsInvalidBearerToken() throws Exception {
        when(decoder.decode("invalid")).thenThrow(new BadJwtException("Invalid token"));
        mvc.perform(post(TICKETS).header("Authorization", "Bearer invalid")
                        .contentType("application/json").content("{}"))
                .andExpect(status().isUnauthorized()).andExpect(jsonPath("$.requestId").exists());
    }

    @Test
    void checksCompanyMembershipAndUploadAccessEvenOnReplay() throws Exception {
        UUID company = UUID.randomUUID();
        UUID file = UUID.randomUUID();
        TicketCreate companyTicket = new TicketCreate("Profile", "Unable to edit", category, company, List.of(file));
        authenticate(account, "COMPANY");
        submit("company", companyTicket).andExpect(status().isForbidden());
        when(memberships.canRepresent(account, company)).thenReturn(true);
        submit("company", companyTicket).andExpect(status().isForbidden());
        when(uploads.canUse(account, company, null, List.of(file))).thenReturn(true);
        submit("company", companyTicket).andExpect(status().isCreated());
        assertThat(jdbc.queryForObject("SELECT ticket_id FROM support_ticket_attachment WHERE file_id = ?",
                UUID.class, file)).isNotNull();
        when(memberships.canRepresent(account, company)).thenReturn(false);
        submit("company", companyTicket).andExpect(status().isForbidden());
    }

    @Test
    void replaysOnlyMatchingRequestsByTheSameAccount() throws Exception {
        String original = submit("retry", request()).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        String replay = submit("retry", request()).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        assertThat(replay).isEqualTo(original);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM support_ticket WHERE creator_account_id = ?",
                Integer.class, account)).isOne();
        submit("retry", new TicketCreate("Changed", "Details", category, null, null))
                .andExpect(status().isConflict());
        authenticate(UUID.randomUUID(), "CUSTOMER");
        submit("retry", request()).andExpect(status().isCreated());
    }
}
