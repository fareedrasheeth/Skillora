package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Component
@Transactional(propagation = Propagation.MANDATORY)
class TicketNotifications {
    private final JdbcTemplate jdbc;

    TicketNotifications(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    enum Kind {
        CREATED, ASSIGNED, MESSAGE, STATUS_CHANGED, INFORMATION_REQUESTED,
        REFERRED, RESOLVED, CLOSED, FEEDBACK_REQUESTED, OVERDUE
    }

    void ticketChanged(SupportTicketEvent event) {
        SupportTicket ticket = event.getTicket();
        UUID creator = ticket.getCreatorAccountId();
        UUID officer = ticket.getAssignedOfficerId();
        switch (event.getKind()) {
            case CREATED -> enqueue(ticket, event.getId(), creator, Kind.CREATED);
            case ASSIGNMENT_CHANGED -> {
                enqueue(ticket, event.getId(), officer, Kind.ASSIGNED);
                if (!creator.equals(officer)) {
                    enqueue(ticket, event.getId(), creator, Kind.ASSIGNED);
                }
            }
            case STATUS_CHANGED -> statusChanged(event);
            case PRIORITY_CHANGED, CATEGORY_CHANGED -> { /* Internal triage only. */ }
        }
    }

    private void statusChanged(SupportTicketEvent event) {
        SupportTicket ticket = event.getTicket();
        UUID creator = ticket.getCreatorAccountId();
        UUID recipient = creator.equals(event.getActorAccountId()) ? ticket.getAssignedOfficerId() : creator;
        TicketStatus status = TicketStatus.valueOf(event.getNewValue());
        // Assignment has its own event. A requester reply already notifies the officer.
        if (status == TicketStatus.ASSIGNED || (status == TicketStatus.IN_PROGRESS
                && creator.equals(event.getActorAccountId()) && "WAITING_FOR_USER".equals(event.getOldValue()))) {
            return;
        }
        Kind kind = switch (status) {
            case WAITING_FOR_USER -> Kind.INFORMATION_REQUESTED;
            case REFERRED_TO_ADMIN -> Kind.REFERRED;
            case RESOLVED -> Kind.RESOLVED;
            case CLOSED -> Kind.CLOSED;
            default -> Kind.STATUS_CHANGED;
        };
        enqueue(ticket, event.getId(), recipient, kind);
        if (status == TicketStatus.RESOLVED) {
            // The requester can rate a ticket once, even if it is reopened.
            enqueue(ticket, ticket.getId(), creator, Kind.FEEDBACK_REQUESTED);
        }
    }

    void messageCreated(SupportTicket ticket, UUID messageId, UUID sender) {
        UUID recipient = sender.equals(ticket.getCreatorAccountId())
                ? ticket.getAssignedOfficerId() : ticket.getCreatorAccountId();
        if (!sender.equals(recipient)) {
            enqueue(ticket, messageId, recipient, Kind.MESSAGE);
        }
    }

    // The deadline tracker owns the stable ID for each missed target in a ticket cycle.
    void overdue(SupportTicket ticket, UUID deadlineEventId) {
        enqueue(ticket, deadlineEventId, ticket.getAssignedOfficerId(), Kind.OVERDUE);
    }

    private void enqueue(SupportTicket ticket, UUID source, UUID recipient, Kind kind) {
        if (recipient == null) {
            return; // An unassigned ticket has no officer recipient.
        }
        jdbc.update("""
                INSERT INTO support_notification_outbox (id, source_event_id, ticket_id, recipient_account_id, kind)
                VALUES (?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                """, UUID.randomUUID(), source, ticket.getId(), recipient, kind.name());
    }
}
