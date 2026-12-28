package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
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
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketDeadlineTest {
    @Autowired private TicketIntakeService intake;
    @Autowired private TicketAssignmentService assignments;
    @Autowired private TicketMessageService messages;
    @Autowired private TicketLifecycleService lifecycle;
    @Autowired private TicketQueryService queries;
    @Autowired private TicketDeadlineWorker worker;
    @Autowired private EntityManager entities;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private MockMvc mvc;
    @MockitoBean private JwtDecoder decoder;

    private final TicketRequester customer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final OffsetDateTime created = OffsetDateTime.now(ZoneOffset.UTC).minusHours(55).withNano(0);
    private UUID id;

    @BeforeEach
    void prepare() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                officer.accountId(), category);
        id = intake.create(customer, "intake", new TicketCreate("Private", "Issue", category, null, List.of())).id();
        assignments.assign(officer, id, new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, id, new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
        jdbc.update("UPDATE support_ticket SET created_at = ? WHERE id = ?", created, id);
        jdbc.update("UPDATE support_ticket_event SET occurred_at = ? WHERE ticket_id = ? AND ticket_version = 1",
                created.plusMinutes(30), id);
        entities.clear();
    }

    @Test
    void queueAndDetailExposeOperationalDeadlinesWithoutPrivateQueueFields() throws Exception {
        when(decoder.decode("officer")).thenReturn(Jwt.withTokenValue("officer").header("alg", "RS256")
                .subject(officer.accountId().toString()).claim("roles", officer.roles())
                .expiresAt(Instant.now().plusSeconds(120)).build());
        mvc.perform(get("/api/v1/support/tickets?scope=assigned").header("Authorization", "Bearer officer"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.items[0].overdue").value(true))
                .andExpect(jsonPath("$.items[0].firstResponseDueAt").value(created.plusHours(8).toInstant().toString()))
                .andExpect(jsonPath("$.items[0].resolutionDueAt").value(created.plusHours(48).toInstant().toString()))
                .andExpect(jsonPath("$.items[0].subject").doesNotExist());
        mvc.perform(get("/api/v1/support/tickets/" + id).header("Authorization", "Bearer officer"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.timing.queueWaitSeconds").value(1800))
                .andExpect(jsonPath("$.timing.overdue").value(true));
    }

    @Test
    void creatorMessagesAndAssignmentDoNotSatisfyTheFirstReplyClock() {
        messages.send(customer, id, "question", new SupportMessageCreate("Hello", List.of(), false));
        assertThat(queries.detail(officer, id).timing().firstResponseSeconds()).isNull();
        messages.send(officer, id, "reply", new SupportMessageCreate("How can I help?", List.of(), false));
        jdbc.update("UPDATE message SET sent_at = ? WHERE sender_account_id = ?", created.plusHours(2), officer.accountId());
        var timing = queries.detail(officer, id).timing();
        assertThat(timing.firstResponseSeconds()).isEqualTo(7200);
        assertThat(timing.firstResponseDueAt()).isNull();
        assertThat(timing.overdue()).isTrue();
    }

    @Test
    void repeatedPollsNotifyOnlyOncePerMissedTargetAndResolutionCycle() {
        worker.scan();
        worker.scan();
        assertThat(alerts()).isEqualTo(2);
        lifecycle.transition(officer, id, new TicketTransition(TicketStatus.RESOLVED, 2L, null, "Done"));
        worker.scan();
        assertThat(alerts()).isEqualTo(2);
        lifecycle.transition(customer, id, new TicketTransition(TicketStatus.REOPENED, 3L, "Still broken", null));
        jdbc.update("UPDATE support_ticket_event SET occurred_at = ? WHERE ticket_id = ? AND ticket_version = 2",
                created.plusMinutes(45), id);
        jdbc.update("UPDATE support_ticket_event SET occurred_at = ? WHERE ticket_id = ? AND ticket_version = 3",
                created.plusHours(1), id);
        jdbc.update("UPDATE support_ticket_event SET occurred_at = ? WHERE ticket_id = ? AND ticket_version = 4",
                created.plusHours(2), id);
        worker.scan();
        worker.scan();
        assertThat(alerts()).isEqualTo(3);
        assertThat(queries.detail(officer, id).timing().firstResolutionSeconds()).isEqualTo(3600);
    }

    private int alerts() {
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM support_notification_outbox
                WHERE ticket_id = ? AND recipient_account_id = ? AND kind = 'OVERDUE'
                """, Integer.class, id, officer.accountId());
    }
}
