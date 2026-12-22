package lk.skillora.support.ticket;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.annotation.DirtiesContext;
import org.springframework.test.context.TestPropertySource;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.TimeUnit;

import static org.awaitility.Awaitility.await;

@SpringBootTest
@TestPropertySource(locations = "/test-database.properties", properties = {
        "support.notifications.scheduling-enabled=true", "support.notifications.poll-delay=100ms"
})
@DirtiesContext
class TicketNotificationScheduleTest {
    @Test
    void schedulerDeliversCommittedTicketWithoutManualPolling(@Autowired TicketIntakeService intake,
                                                              @Autowired JdbcTemplate jdbc) {
        TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        CreatedTicket ticket = intake.create(creator, "create",
                new TicketCreate("Question", "Private", category, null, List.of()));
        try {
            await().atMost(5, TimeUnit.SECONDS).until(() -> jdbc.queryForObject("""
                    SELECT COUNT(*) FROM support_notification
                    WHERE ticket_id = ? AND recipient_account_id = ? AND kind = 'CREATED' AND channel = 'IN_APP'
                    """, Integer.class, ticket.id(), creator.accountId()) == 1);
        } finally {
            jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
            jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
            jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
            jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        }
    }
}
