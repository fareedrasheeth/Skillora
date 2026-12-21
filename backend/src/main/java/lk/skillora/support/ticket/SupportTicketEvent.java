package lk.skillora.support.ticket;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Immutable;

import java.time.Instant;
import java.util.UUID;

@Entity
@Immutable
@Table(name = "support_ticket_event")
public class SupportTicketEvent {

    public enum Kind {
        CREATED,
        ASSIGNMENT_CHANGED,
        CATEGORY_CHANGED,
        PRIORITY_CHANGED,
        STATUS_CHANGED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "ticket_id")
    private SupportTicket ticket;

    private UUID actorAccountId;
    private UUID requestId;

    // One ticket version can produce several events, such as a claim and a status change.
    private long ticketVersion;
    private long eventSequence;

    @Enumerated(EnumType.STRING)
    private Kind kind;

    private String oldValue;
    private String newValue;
    private String reason;
    private String resolutionSummary;

    @CreationTimestamp
    private Instant occurredAt;

    protected SupportTicketEvent() {
    }

    public SupportTicketEvent(SupportTicket ticket, long eventSequence, UUID actorAccountId,
                              UUID requestId, Kind kind, String oldValue, String newValue, String reason) {
        this.ticket = ticket;
        this.ticketVersion = ticket.getVersion();
        this.eventSequence = eventSequence;
        this.actorAccountId = actorAccountId;
        this.requestId = requestId;
        this.kind = kind;
        this.oldValue = oldValue;
        this.newValue = newValue;
        this.reason = reason;
        if (kind == Kind.STATUS_CHANGED && TicketStatus.RESOLVED.name().equals(newValue)) {
            this.resolutionSummary = ticket.getResolutionSummary();
        }
    }

    public UUID getId() {
        return id;
    }

    public SupportTicket getTicket() {
        return ticket;
    }

    public UUID getActorAccountId() {
        return actorAccountId;
    }

    public UUID getRequestId() {
        return requestId;
    }

    public long getTicketVersion() {
        return ticketVersion;
    }

    public long getEventSequence() {
        return eventSequence;
    }

    public Kind getKind() {
        return kind;
    }

    public String getOldValue() {
        return oldValue;
    }

    public String getNewValue() {
        return newValue;
    }

    public String getReason() {
        return reason;
    }

    public Instant getOccurredAt() {
        return occurredAt;
    }
}
