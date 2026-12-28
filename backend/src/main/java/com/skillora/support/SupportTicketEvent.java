package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_ticket_event")
public class SupportTicketEvent {
    @Id
    private UUID id;
    @Column(name = "ticket_id", nullable = false)
    private UUID ticketId;
    @Column(name = "event_type", nullable = false)
    private String eventType;
    @Column(name = "actor_account_id")
    private UUID actorAccountId;
    @Column(name = "from_status")
    private String fromStatus;
    @Column(name = "to_status")
    private String toStatus;
    private String reason;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SupportTicketEvent() {}

    public SupportTicketEvent(UUID ticketId, String eventType, UUID actorAccountId, String fromStatus,
                              String toStatus, String reason, Instant now) {
        this.id = UUID.randomUUID();
        this.ticketId = ticketId;
        this.eventType = eventType;
        this.actorAccountId = actorAccountId;
        this.fromStatus = fromStatus;
        this.toStatus = toStatus;
        this.reason = reason;
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public UUID getTicketId() { return ticketId; }
    public String getEventType() { return eventType; }
    public String getFromStatus() { return fromStatus; }
    public String getToStatus() { return toStatus; }
    public Instant getCreatedAt() { return createdAt; }
}
