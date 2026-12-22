package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.UUID;

@Repository
class TicketNotificationInbox {
    private final JdbcTemplate jdbc;
    private final TicketIntakeAccess access;

    TicketNotificationInbox(JdbcTemplate jdbc, TicketIntakeAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    void deliver(UUID id) {
        // Hold the ticket and participant rows until the worker commits this delivery.
        boolean eligible = jdbc.query("""
                SELECT o.recipient_account_id, t.creator_company_id, t.assigned_officer_id
                FROM support_notification_outbox o
                JOIN support_ticket t ON t.id = o.ticket_id
                JOIN conversation c ON c.id = t.conversation_id AND c.purpose = 'SUPPORT'
                JOIN conversation_participant p ON p.conversation_id = c.id AND p.account_id = o.recipient_account_id
                WHERE o.id = ? AND (p.account_id = t.creator_account_id OR p.account_id = t.assigned_officer_id)
                FOR UPDATE
                """, row -> {
                    if (!row.next()) {
                        return false;
                    }
                    UUID recipient = row.getObject("recipient_account_id", UUID.class);
                    UUID company = row.getObject("creator_company_id", UUID.class);
                    return company == null || recipient.equals(row.getObject("assigned_officer_id", UUID.class))
                            || access.canRepresent(recipient, company);
                }, id);
        if (!eligible) {
            return; // The worker discards revoked deliveries. Lookup failures still trigger a retry.
        }
        jdbc.update("""
                INSERT INTO support_notification
                    (id, source_event_id, ticket_id, recipient_account_id, kind, channel, created_at)
                SELECT id, source_event_id, ticket_id, recipient_account_id, kind, channel, created_at
                FROM support_notification_outbox WHERE id = ?
                ON CONFLICT DO NOTHING
                """, id);
    }
}
