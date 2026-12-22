package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.OptimisticLockException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Objects;
import java.util.UUID;
import java.util.function.Supplier;

@Component
class TicketEventRecorder {
    private final EntityManager entities;
    private final JdbcTemplate jdbc;
    private final TicketNotifications notifications;

    TicketEventRecorder(EntityManager entities, JdbcTemplate jdbc, TicketNotifications notifications) {
        this.entities = entities;
        this.jdbc = jdbc;
        this.notifications = notifications;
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

    @Transactional(propagation = Propagation.MANDATORY)
    public void record(SupportTicket ticket, UUID actor, Supplier<TicketIntakeException> conflict, Change... changes) {
        // The versioned UPDATE must win the row lock before we allocate any event sequences.
        long previousVersion = ticket.getVersion();
        try {
            entities.flush();
        } catch (OptimisticLockException changed) {
            throw conflict.get();
        }
        if (ticket.getVersion() == previousVersion) {
            throw new IllegalStateException("Ticket history requires a changed ticket.");
        }
        long sequence = jdbc.queryForObject("""
                SELECT COALESCE(MAX(event_sequence), 0) + 1 FROM support_ticket_event WHERE ticket_id = ?
                """, Long.class, ticket.getId());
        UUID requestId = UUID.randomUUID();
        for (Change change : changes) {
            if (!Objects.equals(change.before(), change.after())) {
                var event = new SupportTicketEvent(ticket, sequence++, actor, requestId,
                        change.kind(), change.before(), change.after(), change.reason());
                entities.persist(event);
                notifications.ticketChanged(event);
            }
        }
        // Ticket details read history through JDBC in the same transaction.
        entities.flush();
    }
}
