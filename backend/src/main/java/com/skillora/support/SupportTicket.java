package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_ticket")
public class SupportTicket {
    @Id
    private UUID id;
    @Column(name = "requester_account_id", nullable = false)
    private UUID requesterAccountId;
    @Column(nullable = false)
    private String subject;
    @Column(nullable = false)
    private String description;
    @Column(name = "category_id", nullable = false)
    private String categoryId;
    @Column(name = "category_name", nullable = false)
    private String categoryName;
    @Column(nullable = false)
    private String status;
    @Column(name = "booking_id")
    private String bookingId;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected SupportTicket() {}

    public SupportTicket(UUID requesterAccountId, String subject, String description, String categoryId,
                         String categoryName, String bookingId, Instant now) {
        this.id = UUID.randomUUID();
        this.requesterAccountId = requesterAccountId;
        this.subject = subject;
        this.description = description;
        this.categoryId = categoryId;
        this.categoryName = categoryName;
        this.status = "OPEN";
        this.bookingId = bookingId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getRequesterAccountId() { return requesterAccountId; }
    public String getSubject() { return subject; }
    public String getDescription() { return description; }
    public String getCategoryId() { return categoryId; }
    public String getCategoryName() { return categoryName; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getBookingId() { return bookingId; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
