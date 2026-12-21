package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.OptimisticLockException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static lk.skillora.support.ticket.TicketStatus.*;

@Service
class TicketLifecycleService {
    private final TicketQueryService queries;
    private final TicketEventRecorder events;
    private final EntityManager entities;
    private final Optional<ReferralStatus> referrals;
    private final Duration reopenWindow;

    TicketLifecycleService(TicketQueryService queries, TicketEventRecorder events, EntityManager entities,
                           Optional<ReferralStatus> referrals,
                           @Value("${support.tickets.reopen-window}") Duration reopenWindow) {
        this.queries = queries;
        this.events = events;
        this.entities = entities;
        this.referrals = referrals;
        this.reopenWindow = reopenWindow;
    }

    interface ReferralStatus {
        boolean currentReferralReturnedOrDecided(UUID ticketId);
    }

    @Transactional
    public TicketDetail transition(TicketRequester actor, UUID id, TicketTransition request) {
        SupportTicket ticket = prepare(actor, id, request.expectedVersion(), request.to());
        TicketStatus from = ticket.getStatus();
        switch (request.to()) {
            case IN_PROGRESS -> {
                if (from == WAITING_FOR_USER && request.reason() == null) {
                    throw TicketIntakeException.invalid("reason", "Explain why work is resuming.");
                }
                if (from == REFERRED_TO_ADMIN && !referrals
                        .map(service -> service.currentReferralReturnedOrDecided(id)).orElse(false)) {
                    throw invalidTransition();
                }
            }
            case RESOLVED -> {
                if (request.resolution() == null) {
                    throw TicketIntakeException.invalid("resolution", "Enter a resolution summary.");
                }
            }
            case REOPENED -> {
                if (request.reason() == null) {
                    throw TicketIntakeException.invalid("reason", "Explain why the ticket needs reopening.");
                }
                Instant resolvedAt = events.latestResolution(id);
                if (resolvedAt == null || Instant.now().isAfter(resolvedAt.plus(reopenWindow))) {
                    throw new TicketIntakeException(HttpStatus.CONFLICT, "INVALID_TICKET_TRANSITION",
                            "The ticket is outside the reopening period.");
                }
            }
            case CLOSED -> { /* Closing preserves the recorded resolution. */ }
            // Assignment, information requests and referrals must use their own workflows.
            default -> throw invalidTransition();
        }
        if (request.to() != RESOLVED && request.resolution() != null) {
            throw TicketIntakeException.invalid("resolution", "Supply a summary only when resolving a ticket.");
        }
        change(ticket, actor, request.to(), request.reason(), request.resolution());
        return queries.detail(actor, id);
    }

    // These changes must commit or roll back with the message or referral that triggered them.
    @Transactional(propagation = Propagation.MANDATORY)
    public void informationRequested(TicketRequester actor, UUID id, long expectedVersion, String message) {
        SupportTicket ticket = prepare(actor, id, expectedVersion, WAITING_FOR_USER);
        if (message == null || message.isBlank()) {
            throw TicketIntakeException.invalid("body", "Enter the information request.");
        }
        change(ticket, actor, WAITING_FOR_USER, null, null);
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void creatorReplied(TicketRequester actor, UUID id, long expectedVersion) {
        SupportTicket ticket = queries.readableTicket(actor, id);
        if (!actor.accountId().equals(ticket.getCreatorAccountId())) {
            throw TicketIntakeException.forbidden();
        }
        checkVersion(ticket, expectedVersion);
        if (ticket.getStatus() == WAITING_FOR_USER) {
            change(ticket, actor, IN_PROGRESS, null, null);
        }
    }

    @Transactional(propagation = Propagation.MANDATORY)
    public void referralCreated(TicketRequester actor, UUID id, long expectedVersion, String reason) {
        SupportTicket ticket = prepare(actor, id, expectedVersion, REFERRED_TO_ADMIN);
        if (reason == null || reason.isBlank()) {
            throw TicketIntakeException.invalid("reason", "Enter a referral reason.");
        }
        change(ticket, actor, REFERRED_TO_ADMIN, reason.strip(), null);
    }

    private SupportTicket prepare(TicketRequester actor, UUID id, long expectedVersion, TicketStatus to) {
        SupportTicket ticket = queries.readableTicket(actor, id);
        // Both the authorised creator and the current officer may reopen a ticket.
        if (to != REOPENED && (!actor.isOfficer() || !actor.accountId().equals(ticket.getAssignedOfficerId()))) {
            throw TicketIntakeException.forbidden();
        }
        checkVersion(ticket, expectedVersion);
        if (!ticket.getStatus().canMoveTo(to)) {
            throw invalidTransition();
        }
        return ticket;
    }

    private void change(SupportTicket ticket, TicketRequester actor, TicketStatus to, String reason, String resolution) {
        TicketStatus from = ticket.getStatus();
        ticket.transitionTo(to, resolution);
        try {
            entities.flush();
        } catch (OptimisticLockException changed) {
            throw staleTicket();
        }
        events.record(ticket, actor.accountId(), new TicketEventRecorder.Change(
                SupportTicketEvent.Kind.STATUS_CHANGED, from.name(), to.name(), reason));
    }

    private static void checkVersion(SupportTicket ticket, long expectedVersion) {
        if (ticket.getVersion() != expectedVersion) {
            throw staleTicket();
        }
    }

    private static TicketIntakeException invalidTransition() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "INVALID_TICKET_TRANSITION",
                "This action is unavailable for the current ticket status.");
    }

    private static TicketIntakeException staleTicket() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "STALE_TICKET",
                "The ticket has changed. Refresh it before saving.");
    }
}
