package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
class TicketNotificationInbox {
    private final JdbcTemplate jdbc;

    TicketNotificationInbox(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    void deliver(UUID id) {
        jdbc.update("""
                INSERT INTO support_notification
                    (id, source_event_id, ticket_id, recipient_account_id, kind, channel, created_at)
                SELECT id, source_event_id, ticket_id, recipient_account_id, kind, channel, created_at
                FROM support_notification_outbox WHERE id = ?
                ON CONFLICT DO NOTHING
                """, id);
    }
}
