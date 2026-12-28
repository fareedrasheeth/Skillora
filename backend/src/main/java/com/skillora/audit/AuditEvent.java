package com.skillora.audit;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "audit_event")
public class AuditEvent {

    @Id
    private UUID id;
    @Column(name = "actor_account_id")
    private UUID actorAccountId;
    @Column(nullable = false)
    private String operation;
    @Column(name = "target_type")
    private String targetType;
    @Column(name = "target_id")
    private String targetId;
    private String reason;
    @Column(name = "request_id")
    private String requestId;
    private String details;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected AuditEvent() {}

    AuditEvent(UUID actorAccountId, AuditEntry e, String requestId, Instant now) {
        this.id = UUID.randomUUID();
        this.actorAccountId = actorAccountId;
        this.operation = e.operation();
        this.targetType = e.targetType();
        this.targetId = e.targetId();
        this.reason = trim(e.reason(), 500);
        this.details = trim(e.details(), 2000);
        this.requestId = requestId;
        this.createdAt = now;
    }

    private static String trim(String s, int max) {
        return s == null || s.length() <= max ? s : s.substring(0, max);
    }

    public UUID getId() { return id; }
    public UUID getActorAccountId() { return actorAccountId; }
    public String getOperation() { return operation; }
    public String getTargetType() { return targetType; }
    public String getTargetId() { return targetId; }
    public String getReason() { return reason; }
    public String getRequestId() { return requestId; }
    public String getDetails() { return details; }
    public Instant getCreatedAt() { return createdAt; }
}
