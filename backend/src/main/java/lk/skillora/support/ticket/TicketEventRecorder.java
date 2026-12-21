package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Component
class TicketEventRecorder {
    private final EntityManager entities;
    private final JdbcTemplate jdbc;

    TicketEventRecorder(EntityManager entities, JdbcTemplate jdbc) {
        this.entities = entities;
        this.jdbc = jdbc;
    }

    record Change(SupportTicketEvent.Kind kind, String before, String after, String reason) {
    }

    Instant latestResolution(UUID ticketId) {
        return jdbc.query("""
                SELECT occurred_at FROM support_ticket_event
                WHERE ticket_id = ? AND kind = 'STATUS_CHANGED' AND new_value = 'RESOLVED'
                ORDER BY event_sequence DESC LIMIT 1
                """, rows -> rows.next() ? rows.getTimestamp("occurred_at").toInstant() : null, ticketId);
    }

    // Call after flushing the version-checked ticket update, while the transaction holds the row lock.
    void record(SupportTicket ticket, UUID actor, Change... changes) {
        long sequence = jdbc.queryForObject("""
                SELECT COALESCE(MAX(event_sequence), 0) + 1 FROM support_ticket_event WHERE ticket_id = ?
                """, Long.class, ticket.getId());
        UUID requestId = UUID.randomUUID();
        for (Change change : changes) {
            if (!Objects.equals(change.before(), change.after())) {
                entities.persist(new SupportTicketEvent(ticket, sequence++, actor, requestId,
                        change.kind(), change.before(), change.after(), change.reason()));
            }
        }
        // Ticket details read history through JDBC in the same transaction.
        entities.flush();
    }
}
