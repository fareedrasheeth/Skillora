package com.skillora.notifications;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "notification")
public class Notification {

    @Id
    private UUID id;
    @Column(name = "recipient_account_id", nullable = false)
    private UUID recipientAccountId;
    @Column(name = "event_type", nullable = false)
    private String eventType;
    @Column(nullable = false)
    private String title;
    private String body;
    @Column(name = "target_type")
    private String targetType;
    @Column(name = "target_id")
    private String targetId;
    @Column(nullable = false)
    private String channel;
    @Column(name = "source_event_id", nullable = false)
    private String sourceEventId;
    @Column(name = "read_at")
    private Instant readAt;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Notification() {}

    Notification(NotificationCommand c, Instant now) {
        this.id = UUID.randomUUID();
        this.recipientAccountId = c.recipientAccountId();
        this.eventType = c.eventType();
        this.title = c.title();
        this.body = c.body();
        this.targetType = c.targetType();
        this.targetId = c.targetId();
        this.channel = c.channel();
        this.sourceEventId = c.sourceEventId();
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public UUID getRecipientAccountId() { return recipientAccountId; }
    public String getEventType() { return eventType; }
    public String getTitle() { return title; }
    public String getBody() { return body; }
    public String getTargetType() { return targetType; }
    public String getTargetId() { return targetId; }
    public String getChannel() { return channel; }
    public String getSourceEventId() { return sourceEventId; }
    public Instant getReadAt() { return readAt; }
    public void markRead(Instant now) { if (readAt == null) readAt = now; }
    public Instant getCreatedAt() { return createdAt; }
}
