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
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.hamcrest.Matchers.containsString;
import static org.hamcrest.Matchers.not;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class SupportReportingTest {
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private static final String ADMIN = "ADMINISTRATOR";
    private static final String REPORT = "/api/v1/support/analytics";
    private static final String DASHBOARD = "/api/v1/support/dashboard";
    private static final String PERIOD = "?from=2025-03-10&to=2025-03-10";
    private static final OffsetDateTime DAY = OffsetDateTime.parse("2025-03-10T00:00:00Z");

    @Autowired private MockMvc mvc;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean private JwtDecoder decoder;

    private final UUID officer = UUID.randomUUID();
    private final UUID admin = UUID.randomUUID();
    private final UUID requester = UUID.randomUUID();
    private final UUID category = UUID.randomUUID();
    private final UUID hidden = UUID.randomUUID();

    @BeforeEach
    void setup() {
        signIn("officer", officer, OFFICER);
        signIn("admin", admin, ADMIN);
        signIn("customer", requester, "CUSTOMER");
        signIn("wrong-role", admin, OFFICER);
        for (UUID id : List.of(category, hidden)) {
            String name = "Test " + id;
            jdbc.update("""
                    INSERT INTO ticket_category (id, name, normalized_name, created_at, updated_at)
                    VALUES (?, ?, LOWER(?), ?, ?)
                    """, id, name, name, DAY, DAY);
        }
        grant(officer, OFFICER, category);
        grant(admin, ADMIN, category);
        queue(category);
    }

    private void signIn(String token, UUID id, String role) {
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(id.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(120)).build());
    }

    private void grant(UUID account, String role, UUID id) {
        jdbc.update("INSERT INTO support_reporting_access (account_id, role_name, category_id) VALUES (?, ?, ?)",
                account, role, id);
    }

    private void queue(UUID id) {
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)", officer, id);
    }

    private UUID ticket(UUID categoryId, String subject, int minute, String priority, String state) {
        UUID id = UUID.randomUUID();
        UUID chat = UUID.randomUUID();
        OffsetDateTime created = DAY.plusMinutes(minute);
        jdbc.update("INSERT INTO conversation (id, purpose, created_at) VALUES (?, 'SUPPORT', ?)", chat, created);
        jdbc.update("""
                INSERT INTO support_ticket (id, creator_account_id, category_id, conversation_id, subject, description,
                    priority, status, version, created_at, updated_at, resolution_summary)
                VALUES (?, ?, ?, ?, ?, 'Private description', ?, ?, 20, ?, ?, ?)
                """, id, requester, categoryId, chat, subject, priority, state, created, created,
                state.equals("RESOLVED") ? "Private resolution" : null);
        event(id, 1, minute, "CREATED", null, "OPEN");
        return id;
    }

    private void event(UUID ticket, int sequence, int minute, String kind, String oldValue, String newValue) {
        jdbc.update("""
                INSERT INTO support_ticket_event (id, ticket_id, actor_account_id, request_id, ticket_version,
                    event_sequence, kind, old_value, new_value, reason, occurred_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Private audit note', ?)
                """, UUID.randomUUID(), ticket, officer, UUID.randomUUID(), sequence - 1, sequence,
                kind, oldValue, newValue, DAY.plusMinutes(minute));
    }

    private void transition(UUID ticket, int sequence, int minute, String from, String to) {
        event(ticket, sequence, minute, "STATUS_CHANGED", from, to);
    }

    private void feedback(UUID ticket, int minute, int rating) {
        jdbc.update("""
                INSERT INTO support_feedback (ticket_id, creator_account_id, rating, comment, submitted_at)
                VALUES (?, ?, ?, 'Private rating', ?)
                """, ticket, requester, rating, DAY.plusMinutes(minute));
    }

    private ResultActions read(String token, String path) throws Exception {
        return mvc.perform(get(path).header("Authorization", "Bearer " + token));
    }

    private UUID reopenedTicket() {
        UUID id = ticket(category, "Sign-in error for private@example.org", 0, "MEDIUM", "REOPENED");
        transition(id, 2, 10, "OPEN", "ASSIGNED");
        transition(id, 3, 20, "ASSIGNED", "IN_PROGRESS");
        transition(id, 4, 60, "IN_PROGRESS", "WAITING_FOR_USER");
        transition(id, 5, 120, "WAITING_FOR_USER", "IN_PROGRESS");
        transition(id, 6, 180, "IN_PROGRESS", "REFERRED_TO_ADMIN");
        transition(id, 7, 300, "REFERRED_TO_ADMIN", "IN_PROGRESS");
        transition(id, 8, 420, "IN_PROGRESS", "RESOLVED");
        transition(id, 9, 450, "RESOLVED", "REOPENED");
        jdbc.update("""
                INSERT INTO message (id, conversation_id, message_sequence, sender_account_id, request_key, body, sent_at)
                SELECT ?, conversation_id, 1, ?, 'reply', 'Private reply', ? FROM support_ticket WHERE id = ?
                """, UUID.randomUUID(), officer, DAY.plusMinutes(60), id);
        jdbc.update("""
                INSERT INTO ticket_referral (id, ticket_id, ticket_version, officer_account_id, case_type,
                        reason, state, created_at, updated_at)
                VALUES (?, ?, 5, ?, 'VERIFICATION', 'Private case', 'DISPOSITION_RECORDED', ?, ?)
                """, UUID.randomUUID(), id, officer, DAY.plusMinutes(180), DAY.plusMinutes(270));
        feedback(id, 430, 4);
        return id;
    }

    @Test
    void measuresTheCreationCohortAndKeepsOperationalHistoryPrivate() throws Exception {
        UUID reopened = reopenedTicket();
        ticket(category, "Password help", 1390, "URGENT", "OPEN");
        ticket(category, "File upload", 1080, "URGENT", "OPEN");
        ticket(category, "Before period", -1, "LOW", "OPEN");
        ticket(category, "After period", 1440, "LOW", "OPEN");
        ticket(hidden, "Password reset", 0, "HIGH", "OPEN");
        for (String token : List.of("officer", "admin")) {
            read(token, REPORT + PERIOD).andExpect(status().isOk())
                    .andExpect(header().string("Cache-Control", "no-store"))
                    .andExpect(jsonPath("$.total").value(3)).andExpect(jsonPath("$.backlog").value(3))
                    .andExpect(jsonPath("$.countsByStatus.OPEN").value(2))
                    .andExpect(jsonPath("$.countsByStatus.REOPENED").value(1))
                    .andExpect(jsonPath("$.countsByPriority.URGENT").value(2))
                    .andExpect(jsonPath("$.countsByCategory['Test " + category + "']").value(3))
                    .andExpect(jsonPath("$.overdue").value(1)).andExpect(jsonPath("$.upcoming").value(1))
                    .andExpect(jsonPath("$.resolved").value(1))
                    .andExpect(jsonPath("$.resolutionRate").value(org.hamcrest.Matchers.closeTo(33.333, .001)))
                    .andExpect(jsonPath("$.averages.firstResponseSeconds").value(3600.0))
                    .andExpect(jsonPath("$.averages.queueWaitSeconds").value(600.0))
                    .andExpect(jsonPath("$.averages.resolutionSeconds").value(14400.0))
                    .andExpect(jsonPath("$.averages.referralTurnaroundSeconds").value(5400.0))
                    .andExpect(jsonPath("$.sampleSizes.resolutionSeconds").value(1))
                    .andExpect(jsonPath("$.sampleSizes.firstResponseSeconds").value(1))
                    .andExpect(jsonPath("$.referrals").value(1))
                    .andExpect(jsonPath("$.averages.satisfaction").value(4.0))
                    .andExpect(jsonPath("$.ratings['4']").value(1))
                    .andExpect(jsonPath("$.trends[0].day").value("2025-03-10"))
                    .andExpect(jsonPath("$.trends[0].created").value(3))
                    .andExpect(jsonPath("$.trends[0].ratings").value(1))
                    .andExpect(jsonPath("$.trends[0].referrals").value(1))
                    .andExpect(jsonPath("$.recurringIssues['Sign-in and recovery']").value(2))
                    .andExpect(jsonPath("$.recentActivity.length()").value(5))
                    .andExpect(content().string(not(containsString("Private"))))
                    .andExpect(content().string(not(containsString("private@example.org"))))
                    .andExpect(content().string(not(containsString(reopened.toString()))))
                    .andExpect(content().string(not(containsString(hidden.toString()))));
        }
        read("officer", DASHBOARD + PERIOD + "&priority=URGENT&categoryId=" + category)
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(2))
                .andExpect(jsonPath("$.sampleSizes.firstResponseSeconds").value(0))
                .andExpect(jsonPath("$.averages.firstResponseSeconds").doesNotExist());
    }

    @Test
    void grantsAndQueueScopeAreCheckedOnEveryRead() throws Exception {
        ticket(hidden, "Restricted", 1, "HIGH", "OPEN");
        mvc.perform(get(REPORT)).andExpect(status().isUnauthorized());
        read("customer", REPORT).andExpect(status().isForbidden());
        read("wrong-role", DASHBOARD).andExpect(status().isForbidden());
        read("admin", REPORT + "?categoryId=" + hidden).andExpect(status().isForbidden());
        grant(officer, OFFICER, hidden);
        read("officer", REPORT).andExpect(jsonPath("$.total").value(0));
        queue(hidden);
        read("officer", REPORT).andExpect(jsonPath("$.total").value(1));
        read("officer", "/api/v1/support/reporting-categories").andExpect(jsonPath("$.length()").value(2));
        jdbc.update("UPDATE support_queue_access SET active = false WHERE officer_account_id = ?", officer);
        read("officer", DASHBOARD).andExpect(status().isForbidden());
        read("admin", DASHBOARD).andExpect(status().isOk()).andExpect(jsonPath("$.total").value(0));
        jdbc.update("UPDATE support_reporting_access SET active = false WHERE account_id = ?", admin);
        read("admin", REPORT).andExpect(status().isForbidden());
    }

    @Test
    void pastReportsUndoLaterReclassificationAndExcludeLateOutcomesAndFeedback() throws Exception {
        UUID id = ticket(hidden, "Technical issue", 20, "URGENT", "RESOLVED");
        transition(id, 2, 60, "OPEN", "ASSIGNED");
        transition(id, 3, 90, "ASSIGNED", "IN_PROGRESS");
        event(id, 4, 1441, "CATEGORY_CHANGED", category.toString(), hidden.toString());
        event(id, 5, 1442, "PRIORITY_CHANGED", "LOW", "URGENT");
        transition(id, 6, 1443, "IN_PROGRESS", "RESOLVED");
        feedback(id, 1444, 5);
        read("admin", REPORT + PERIOD).andExpect(jsonPath("$.total").value(0));
        grant(admin, ADMIN, hidden);
        read("admin", REPORT + PERIOD + "&categoryId=" + category + "&priority=LOW")
                .andExpect(status().isOk()).andExpect(jsonPath("$.total").value(1))
                .andExpect(jsonPath("$.countsByStatus.IN_PROGRESS").value(1))
                .andExpect(jsonPath("$.resolved").value(0)).andExpect(jsonPath("$.sampleSizes.satisfaction").value(0))
                .andExpect(jsonPath("$.overdue").value(0)).andExpect(jsonPath("$.upcoming").value(1));
        read("admin", REPORT + "?from=2025-03-10&to=2025-03-11&priority=URGENT")
                .andExpect(jsonPath("$.countsByStatus.RESOLVED").value(1))
                .andExpect(jsonPath("$.trends[1].satisfaction").value(5.0))
                .andExpect(jsonPath("$.trends[1].created").value(0));
    }

    @Test
    void combinesMultipleBatchesAndWeightsAveragesByMeasuredTickets() throws Exception {
        for (int index = 0; index < 251; index++) {
            ticket(category, "Password reset", index, "LOW", "OPEN");
        }
        UUID first = ticket(category, "Sign in", 0, "HIGH", "RESOLVED");
        UUID second = ticket(category, "Sign in", 0, "HIGH", "RESOLVED");
        transition(first, 2, 5, "OPEN", "ASSIGNED");
        transition(first, 3, 6, "ASSIGNED", "IN_PROGRESS");
        transition(first, 4, 10, "IN_PROGRESS", "RESOLVED");
        transition(second, 2, 15, "OPEN", "ASSIGNED");
        transition(second, 3, 16, "ASSIGNED", "IN_PROGRESS");
        transition(second, 4, 30, "IN_PROGRESS", "RESOLVED");
        feedback(first, 12, 2);
        feedback(second, 32, 5);
        read("admin", DASHBOARD + PERIOD).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(253))
                .andExpect(jsonPath("$.countsByPriority.LOW").value(251))
                .andExpect(jsonPath("$.countsByPriority.HIGH").value(2))
                .andExpect(jsonPath("$.resolved").value(2))
                .andExpect(jsonPath("$.averages.resolutionSeconds").value(1200.0))
                .andExpect(jsonPath("$.averages.queueWaitSeconds").value(600.0))
                .andExpect(jsonPath("$.sampleSizes.queueWaitSeconds").value(2))
                .andExpect(jsonPath("$.averages.satisfaction").value(3.5))
                .andExpect(jsonPath("$.trends[0].satisfaction").value(3.5))
                .andExpect(jsonPath("$.recurringIssues['Sign-in and recovery']").value(253))
                .andExpect(jsonPath("$.recentActivity.length()").value(5));
    }

    @Test
    void rejectsInvalidFiltersAndDistinguishesNoSamplesFromZero() throws Exception {
        for (String query : List.of("from=2025-04-02&to=2025-04-01", "to=2999-01-01", "from=invalid",
                "priority=INVALID", "categoryId=invalid")) {
            read("officer", REPORT + "?" + query).andExpect(status().isBadRequest());
        }
        read("officer", DASHBOARD).andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(0)).andExpect(jsonPath("$.countsByStatus.CLOSED").value(0))
                .andExpect(jsonPath("$.sampleSizes.satisfaction").value(0))
                .andExpect(jsonPath("$.resolutionRate").doesNotExist())
                .andExpect(jsonPath("$.averages.satisfaction").doesNotExist());
    }
}
