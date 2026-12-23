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

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.Callable;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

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
class TicketFeedbackTest {
    private static final String PATH = "/api/v1/support/tickets/{id}";
    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private EntityManager entities;
    @Autowired private TicketIntakeService intake;
    @MockitoBean private JwtDecoder decoder;
    @MockitoBean private TicketIntakeAccess.CompanyMembership membership;

    private final UUID creator = UUID.randomUUID();
    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(new TicketRequester(creator, List.of("CUSTOMER")), UUID.randomUUID().toString(),
                new TicketCreate("Help", "Booking issue", category, null, List.of()));
        authenticate(creator, "CUSTOMER");
    }

    private void authenticate(UUID account, String role) {
        when(decoder.decode("test-token")).thenReturn(Jwt.withTokenValue("test-token")
                .header("alg", "RS256").subject(account.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private void finish(String state) {
        jdbc.update("UPDATE support_ticket SET status = ?, resolution_summary = 'Fixed' WHERE id = ?",
                state, ticket.id());
        entities.clear();
    }

    private ResultActions rate(String body) throws Exception {
        return mvc.perform(post(PATH + "/feedback", ticket.id()).header("Authorization", "Bearer test-token")
                .contentType("application/json").content(body));
    }

    @ParameterizedTest
    @ValueSource(strings = {"RESOLVED", "CLOSED"})
    void onlyCreatorSeesReceiptAndCannotReplaceIt(String state) throws Exception {
        finish(state);
        rate("""
                {"rating":5,"comment":"  Thank you!  "}
                """).andExpect(status().isCreated()).andExpect(jsonPath("$.rating").value(5))
                .andExpect(jsonPath("$.comment").value("Thank you!"))
                .andExpect(jsonPath("$.ticketId").value(ticket.id().toString()))
                .andExpect(jsonPath("$.submittedAt").isString());
        rate("{\"rating\":1}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("FEEDBACK_EXISTS"));
        mvc.perform(get(PATH, ticket.id()).header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.feedback.rating").value(5));

        UUID officer = UUID.randomUUID();
        jdbc.update("UPDATE support_ticket SET assigned_officer_id = ? WHERE id = ?", officer, ticket.id());
        entities.clear();
        authenticate(officer, "CUSTOMER_SUPPORT_OFFICER");
        mvc.perform(get(PATH, ticket.id()).header("Authorization", "Bearer test-token"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.feedback").doesNotExist());
    }

    @Test
    void checksOwnershipEligibilityAndCurrentCompanyMembership() throws Exception {
        String body = "{\"rating\":1,\"comment\":\"  \"}";
        rate(body).andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("TICKET_NOT_ELIGIBLE"));
        finish("RESOLVED");
        authenticate(UUID.randomUUID(), "CUSTOMER");
        rate(body).andExpect(status().isNotFound());
        UUID company = UUID.randomUUID();
        jdbc.update("UPDATE support_ticket SET creator_company_id = ? WHERE id = ?", company, ticket.id());
        authenticate(creator, "COMPANY");
        rate(body).andExpect(status().isNotFound());
        when(membership.canRepresent(creator, company)).thenReturn(true);
        rate(body).andExpect(status().isCreated()).andExpect(jsonPath("$.comment").doesNotExist());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"rating\":0}", "{\"rating\":6}", "{\"rating\":2.5}", "{\"rating\":\"4\"}",
            "{\"rating\":4,\"comment\":true}", "{\"rating\":4,\"comment\":\"\\u0000\"}",
            "{\"rating\":5,\"creatorId\":\"other\"}"})
    void rejectsInvalidOrForgedFeedback(String body) throws Exception {
        finish("CLOSED");
        rate(body).andExpect(status().isBadRequest());
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void simultaneousSubmissionsProduceOneReceipt() throws Exception {
        finish("RESOLVED");
        CyclicBarrier start = new CyclicBarrier(2);
        Callable<Integer> submit = () -> {
            start.await(5, TimeUnit.SECONDS);
            return rate("{\"rating\":3}").andReturn().getResponse().getStatus();
        };
        try (var pool = Executors.newFixedThreadPool(2)) {
            var first = pool.submit(submit);
            var second = pool.submit(submit);
            assertThat(List.of(first.get(10, TimeUnit.SECONDS), second.get(10, TimeUnit.SECONDS)))
                    .containsExactlyInAnyOrder(201, 409);
        } finally {
            jdbc.update("DELETE FROM support_feedback WHERE ticket_id = ?", ticket.id());
            jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
            jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
            jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator);
        }
    }
}
