package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

@Component
class TicketOversightAudit implements TicketOversightService.AuditRecorder {
    private final JdbcTemplate jdbc;

    TicketOversightAudit(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    @Transactional(propagation = Propagation.MANDATORY)
    public void record(TicketOversightService.Access access) {
        jdbc.update("""
                INSERT INTO support_oversight_audit
                    (request_id, admin_account_id, purpose, reason, operation, file_id)
                VALUES (?, ?, ?, ?, ?, ?)
                """, access.requestId(), access.adminId(), access.purpose(), access.reason(),
                access.operation().name(), access.fileId());
        if (!access.ticketIds().isEmpty()) {
            jdbc.batchUpdate("INSERT INTO support_oversight_audit_ticket (request_id, ticket_id) VALUES (?, ?)",
                    access.ticketIds(), 100, (statement, ticketId) -> {
                        statement.setObject(1, access.requestId());
                        statement.setObject(2, ticketId);
                    });
        }
    }
}
