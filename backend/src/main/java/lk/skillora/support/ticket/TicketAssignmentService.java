package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.OptimisticLockException;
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
    private final EntityManager entities;
    private final JdbcTemplate jdbc;

    TicketAssignmentService(TicketRepository tickets, TicketQueueAccess queueAccess,
                            TicketQueryService queries, EntityManager entities, JdbcTemplate jdbc) {
        this.tickets = tickets;
        this.queueAccess = queueAccess;
        this.queries = queries;
        this.entities = entities;
        this.jdbc = jdbc;
    }

    @Transactional
    public AssignmentResult assign(TicketRequester actor, UUID id, AssignmentUpdate request) {
        List<UUID> categories = queueAccess.permittedCategories(actor);
        SupportTicket ticket = tickets.findById(id)
                .filter(candidate -> categories.contains(candidate.getCategory().getId()))
                .orElseThrow(() -> new TicketIntakeException(HttpStatus.NOT_FOUND,
                        "TICKET_NOT_FOUND", "Ticket not found."));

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
        // Only the transaction that wins the version check may transfer access.
        try {
            entities.flush();
        } catch (OptimisticLockException changed) {
            throw conflict();
        }

        transferConversation(ticket, previousOfficer);
        recordAssignment(ticket, actor.accountId(), previousOfficer, previousStatus, request.reason());
        return target.equals(actor.accountId())
                ? queries.detail(actor, id)
                : TicketQueryService.QueueItem.from(ticket);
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

    private void recordAssignment(SupportTicket ticket, UUID actor, UUID previousOfficer,
                                  TicketStatus previousStatus, String reason) {
        long sequence = jdbc.queryForObject("""
                SELECT COALESCE(MAX(event_sequence), 0) + 1 FROM support_ticket_event WHERE ticket_id = ?
                """, Long.class, ticket.getId());
        UUID requestId = UUID.randomUUID();
        String oldValue = previousOfficer == null ? null : previousOfficer.toString();
        entities.persist(new SupportTicketEvent(ticket, sequence, actor, requestId,
                SupportTicketEvent.Kind.ASSIGNMENT_CHANGED, oldValue, ticket.getAssignedOfficerId().toString(), reason));
        if (previousStatus != ticket.getStatus()) {
            entities.persist(new SupportTicketEvent(ticket, sequence + 1, actor, requestId,
                    SupportTicketEvent.Kind.STATUS_CHANGED, previousStatus.name(), ticket.getStatus().name(), null));
        }
        // The detail query reads status history through JDBC in this transaction.
        entities.flush();
    }

    private static TicketIntakeException conflict() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "ASSIGNMENT_CONFLICT",
                "The ticket changed or is no longer available. Refresh the queue.");
    }
}
