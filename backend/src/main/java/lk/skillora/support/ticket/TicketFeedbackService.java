package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
class TicketFeedbackService {
    private final JdbcTemplate jdbc;
    private final TicketIntakeAccess access;

    TicketFeedbackService(JdbcTemplate jdbc, TicketIntakeAccess access) {
        this.jdbc = jdbc;
        this.access = access;
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Receipt(UUID ticketId, int rating, String comment, Instant submittedAt) {}

    private record Target(UUID companyId, TicketStatus status) {}

    @Transactional
    public Receipt submit(TicketRequester actor, UUID id, SupportFeedbackCreate request) {
        // Serialize eligibility checks with reopening and other lifecycle updates.
        Target target = jdbc.query("""
                SELECT creator_company_id, status FROM support_ticket
                WHERE id = ? AND creator_account_id = ? FOR UPDATE
                """, (row, index) -> new Target(row.getObject("creator_company_id", UUID.class),
                TicketStatus.valueOf(row.getString("status"))), id, actor.accountId())
                .stream().findFirst().orElseThrow(TicketIntakeException::notFound);
        if (!access.canActFor(actor, target.companyId())) {
            throw TicketIntakeException.notFound();
        }
        if (target.status() != TicketStatus.RESOLVED && target.status() != TicketStatus.CLOSED) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "TICKET_NOT_ELIGIBLE",
                    "Only resolved or closed tickets can be rated.");
        }
        int inserted = jdbc.update("""
                INSERT INTO support_feedback (ticket_id, creator_account_id, rating, comment)
                VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING
                """, id, actor.accountId(), request.rating(), request.comment());
        if (inserted == 0) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "FEEDBACK_EXISTS",
                    "You have already rated this ticket.");
        }
        return find(id, actor.accountId());
    }

    Receipt find(UUID id, UUID creatorId) {
        return jdbc.query("""
                SELECT rating, comment, submitted_at FROM support_feedback
                WHERE ticket_id = ? AND creator_account_id = ?
                """, (row, index) -> new Receipt(id, row.getInt("rating"), row.getString("comment"),
                row.getTimestamp("submitted_at").toInstant()), id, creatorId).stream().findFirst().orElse(null);
    }
}
