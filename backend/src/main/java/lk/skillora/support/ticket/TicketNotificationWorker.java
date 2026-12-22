package lk.skillora.support.ticket;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.UUID;

@Component
class TicketNotificationWorker {
    private static final Logger log = LoggerFactory.getLogger(TicketNotificationWorker.class);
    private final JdbcTemplate jdbc;
    private final TicketNotificationInbox inbox;
    private final TransactionTemplate transaction;

    TicketNotificationWorker(JdbcTemplate jdbc, TicketNotificationInbox inbox, PlatformTransactionManager manager) {
        this.jdbc = jdbc;
        this.inbox = inbox;
        this.transaction = new TransactionTemplate(manager);
        this.transaction.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    private record Pending(UUID id, int attempts) {
    }

    void deliverPending() {
        var batch = jdbc.query("""
                SELECT id, attempts FROM support_notification_outbox
                WHERE available_at <= CURRENT_TIMESTAMP ORDER BY available_at, id LIMIT 50
                """, (row, index) -> new Pending(row.getObject("id", UUID.class), row.getInt("attempts")));
        for (Pending pending : batch) {
            try {
                // A failed delivery rolls back only this item, including any partial inbox write.
                transaction.executeWithoutResult(status -> deliver(pending));
            } catch (RuntimeException failure) {
                retryLater(pending, failure);
            }
        }
    }

    private void deliver(Pending pending) {
        // Another worker may already be delivering this item or have rescheduled it.
        var locked = jdbc.queryForList("""
                SELECT id FROM support_notification_outbox
                WHERE id = ? AND attempts = ? AND available_at <= CURRENT_TIMESTAMP
                FOR UPDATE SKIP LOCKED
                """, UUID.class, pending.id(), pending.attempts());
        if (locked.isEmpty()) {
            return;
        }
        inbox.deliver(pending.id());
        jdbc.update("DELETE FROM support_notification_outbox WHERE id = ?", pending.id());
    }

    private void retryLater(Pending pending, RuntimeException failure) {
        long seconds = Math.min(300L, 5L << Math.min(6, pending.attempts()));
        OffsetDateTime next = OffsetDateTime.now(ZoneOffset.UTC).plusSeconds(seconds);
        jdbc.update("""
                UPDATE support_notification_outbox SET attempts = attempts + 1, available_at = ?
                WHERE id = ? AND attempts = ?
                """, next, pending.id(), pending.attempts());
        log.warn("Support notification {} failed ({}), retry in {} seconds",
                pending.id(), failure.getClass().getSimpleName(), seconds);
    }
}
