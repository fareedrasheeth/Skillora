package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.UUID;

@Component
class TicketDeadlineWorker {
    private final JdbcTemplate jdbc;
    private final TicketTimelines timelines;
    private final EntityManager entities;
    private final TicketNotifications notifications;
    private final TransactionTemplate transaction;

    TicketDeadlineWorker(JdbcTemplate jdbc, TicketTimelines timelines, EntityManager entities,
                         TicketNotifications notifications, PlatformTransactionManager manager) {
        this.jdbc = jdbc;
        this.timelines = timelines;
        this.entities = entities;
        this.notifications = notifications;
        this.transaction = new TransactionTemplate(manager);
    }

    void scan() {
        Instant now = Instant.now();
        UUID cursor = null;
        do {
            String after = cursor == null ? "" : " AND id > ?";
            var batch = jdbc.query("""
                    SELECT id, created_at, priority, version FROM support_ticket
                    WHERE assigned_officer_id IS NOT NULL AND status NOT IN ('RESOLVED', 'CLOSED')
                    """ + after + " ORDER BY id LIMIT 100",
                    (row, index) -> new TicketTimelines.Source(row.getObject("id", UUID.class),
                            row.getTimestamp("created_at").toInstant(), TicketPriority.valueOf(row.getString("priority")),
                            row.getLong("version")), cursor == null ? new Object[0] : new Object[]{cursor});
            if (batch.isEmpty()) return;
            var timings = timelines.measure(batch, now);
            for (var item : batch) {
                if (timings.get(item.id()).overdue()) {
                    transaction.executeWithoutResult(status -> notifyIfStillOverdue(item.id()));
                }
            }
            cursor = batch.getLast().id();
        } while (true);
    }

    private void notifyIfStillOverdue(UUID id) {
        // Serialize the final check with incoming messages, resolution and reassignment.
        SupportTicket ticket = entities.find(SupportTicket.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (ticket == null || ticket.getAssignedOfficerId() == null
                || ticket.getStatus() == TicketStatus.RESOLVED || ticket.getStatus() == TicketStatus.CLOSED) return;
        TicketTiming timing = timelines.current(ticket);
        Instant now = Instant.now();
        if (TicketTiming.missed(timing.firstResponseDueAt(), now)) {
            notifications.overdue(ticket, event(id, "response", 1));
        }
        if (TicketTiming.missed(timing.resolutionDueAt(), now)) {
            notifications.overdue(ticket, event(id, "resolution", timing.resolutionCycle()));
        }
    }

    // Stable across polls, priority changes and transfers. The outbox claims each source exactly once.
    private UUID event(UUID ticketId, String target, int cycle) {
        return UUID.nameUUIDFromBytes(("support:" + ticketId + ":" + target + ":" + cycle)
                .getBytes(StandardCharsets.UTF_8));
    }
}
