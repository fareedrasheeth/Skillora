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
    public TicketDetail claim(TicketRequester actor, UUID id, AssignmentUpdate request) {
        if (request.officerId() != null && !request.officerId().equals(actor.accountId())) {
            throw TicketIntakeException.forbidden();
        }
        List<UUID> categories = queueAccess.permittedCategories(actor);
        SupportTicket ticket = tickets.findById(id)
                .filter(candidate -> categories.contains(candidate.getCategory().getId()))
                .orElseThrow(() -> new TicketIntakeException(HttpStatus.NOT_FOUND,
                        "TICKET_NOT_FOUND", "Ticket not found."));

        TicketStatus previous = ticket.getStatus();
        if (!ticket.tryClaim(actor.accountId(), request.expectedVersion())) {
            throw conflict();
        }
        // Force the version-checked UPDATE before recording any effects of the claim.
        try {
            entities.flush();
        } catch (OptimisticLockException lostClaim) {
            throw conflict();
        }

        jdbc.update("""
                INSERT INTO conversation_participant (conversation_id, account_id)
                VALUES (?, ?) ON CONFLICT DO NOTHING
                """, ticket.getConversationId(), actor.accountId());
        recordClaim(ticket, previous, request.reason());
        return queries.detail(actor, id);
    }

    private void recordClaim(SupportTicket ticket, TicketStatus previous, String reason) {
        long sequence = jdbc.queryForObject("""
                SELECT COALESCE(MAX(event_sequence), 0) + 1 FROM support_ticket_event WHERE ticket_id = ?
                """, Long.class, ticket.getId());
        UUID requestId = UUID.randomUUID();
        UUID officer = ticket.getAssignedOfficerId();
        entities.persist(new SupportTicketEvent(ticket, sequence, officer, requestId,
                SupportTicketEvent.Kind.ASSIGNMENT_CHANGED, null, officer.toString(), reason));
        entities.persist(new SupportTicketEvent(ticket, sequence + 1, officer, requestId,
                SupportTicketEvent.Kind.STATUS_CHANGED, previous.name(), ticket.getStatus().name(), null));
        // The detail query reads status history through JDBC in this transaction.
        entities.flush();
    }

    private static TicketIntakeException conflict() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "ASSIGNMENT_CONFLICT",
                "The ticket changed or is no longer available. Refresh the queue.");
    }
}
