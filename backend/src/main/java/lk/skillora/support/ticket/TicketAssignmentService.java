package lk.skillora.support.ticket;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

@Service
class TicketAssignmentService {
    private final TicketRepository tickets;
    private final TicketQueueAccess queueAccess;
    private final TicketQueryService queries;
    private final TicketEventRecorder events;
    private final JdbcTemplate jdbc;

    TicketAssignmentService(TicketRepository tickets, TicketQueueAccess queueAccess,
                            TicketQueryService queries, TicketEventRecorder events, JdbcTemplate jdbc) {
        this.tickets = tickets;
        this.queueAccess = queueAccess;
        this.queries = queries;
        this.events = events;
        this.jdbc = jdbc;
    }

    @Transactional
    public TicketUpdateResult assign(TicketRequester actor, UUID id, AssignmentUpdate request) {
        List<UUID> categories = queueAccess.permittedCategories(actor);
        SupportTicket ticket = tickets.findById(id)
                .filter(candidate -> categories.contains(candidate.getCategory().getId()))
                .orElseThrow(TicketIntakeException::notFound);

        UUID previousOfficer = ticket.getAssignedOfficerId();
        TicketStatus previousStatus = ticket.getStatus();
        UUID target = request.officerId() == null ? actor.accountId() : request.officerId();
        // An omitted officer ID always means a claim, even for a queue manager.
        if (request.officerId() == null && previousOfficer != null) {
            throw conflict();
        }
        if (previousOfficer != null || !target.equals(actor.accountId())) {
            queueAccess.requireManagement(actor.accountId(), ticket.getCategory().getId(), target);
        }
        if (!ticket.tryAssign(target, request.expectedVersion())) {
            throw conflict();
        }
        events.record(ticket, actor.accountId(), TicketAssignmentService::conflict,
                new TicketEventRecorder.Change(SupportTicketEvent.Kind.ASSIGNMENT_CHANGED,
                        previousOfficer == null ? null : previousOfficer.toString(), target.toString(), request.reason()),
                new TicketEventRecorder.Change(SupportTicketEvent.Kind.STATUS_CHANGED,
                        previousStatus.name(), ticket.getStatus().name(), null));
        transferConversation(ticket, previousOfficer);
        return queries.afterUpdate(actor, ticket);
    }

    private void transferConversation(SupportTicket ticket, UUID previousOfficer) {
        if (previousOfficer != null && !previousOfficer.equals(ticket.getCreatorAccountId())) {
            jdbc.update("""
                    DELETE FROM conversation_participant WHERE conversation_id = ? AND account_id = ?
                    """, ticket.getConversationId(), previousOfficer);
        }
        jdbc.update("""
                INSERT INTO conversation_participant (conversation_id, account_id)
                VALUES (?, ?) ON CONFLICT DO NOTHING
                """, ticket.getConversationId(), ticket.getAssignedOfficerId());
    }

    private static TicketIntakeException conflict() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "ASSIGNMENT_CONFLICT",
                "The ticket changed or is no longer available. Refresh the queue.");
    }
}
