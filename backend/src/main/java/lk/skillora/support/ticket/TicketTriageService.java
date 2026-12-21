package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import jakarta.persistence.OptimisticLockException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
class TicketTriageService {
    private final TicketRepository tickets;
    private final TicketQueueAccess queueAccess;
    private final TicketQueryService queries;
    private final TicketEventRecorder events;
    private final EntityManager entities;

    TicketTriageService(TicketRepository tickets, TicketQueueAccess queueAccess, TicketQueryService queries,
                        TicketEventRecorder events, EntityManager entities) {
        this.tickets = tickets;
        this.queueAccess = queueAccess;
        this.queries = queries;
        this.events = events;
        this.entities = entities;
    }

    @Transactional
    public TicketUpdateResult update(TicketRequester actor, UUID id, TicketTriage request) {
        if (!actor.isOfficer()) {
            throw TicketIntakeException.forbidden();
        }
        if (request.priority() == null && request.categoryId() == null) {
            throw TicketIntakeException.invalid("priority", "Supply a priority or category.");
        }

        // Validate the public category independently of whether this ticket exists.
        TicketCategory requested = request.categoryId() == null ? null : activeCategory(request.categoryId());
        SupportTicket ticket = tickets.findById(id).orElseThrow(TicketIntakeException::notFound);
        TicketCategory category = requested == null ? ticket.getCategory() : requested;
        queueAccess.requireTriage(actor.accountId(), ticket, category.getId());
        if (ticket.getVersion() != request.expectedVersion()) {
            throw staleTicket();
        }
        if (ticket.getStatus() == TicketStatus.RESOLVED || ticket.getStatus() == TicketStatus.CLOSED) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "INVALID_TICKET_STATE",
                    "Reopen the ticket before changing priority or category.");
        }

        TicketPriority oldPriority = ticket.getPriority();
        UUID oldCategory = ticket.getCategory().getId();
        TicketPriority priority = request.priority() == null ? oldPriority : request.priority();
        if (priority == oldPriority && oldCategory.equals(category.getId())) {
            String field = request.priority() == null ? "categoryId" : "priority";
            throw TicketIntakeException.invalid(field, "Change the priority or category before saving.");
        }

        ticket.triage(priority, category);
        try {
            entities.flush();
        } catch (OptimisticLockException changed) {
            throw staleTicket();
        }
        events.record(ticket, actor.accountId(),
                new TicketEventRecorder.Change(SupportTicketEvent.Kind.PRIORITY_CHANGED,
                        oldPriority.name(), priority.name(), request.reason()),
                new TicketEventRecorder.Change(SupportTicketEvent.Kind.CATEGORY_CHANGED,
                        oldCategory.toString(), category.getId().toString(), request.reason()));
        return queries.afterUpdate(actor, ticket);
    }

    private TicketCategory activeCategory(UUID id) {
        TicketCategory category = entities.find(TicketCategory.class, id, LockModeType.PESSIMISTIC_READ);
        if (category == null || !category.isActive()) {
            throw TicketIntakeException.invalid("categoryId", "Choose an active ticket category.");
        }
        return category;
    }

    private static TicketIntakeException staleTicket() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "STALE_TICKET",
                "The ticket has changed. Refresh it before saving.");
    }
}
