package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_feedback")
public class SupportFeedback {
    @Id
    private UUID id;
    @Column(name = "ticket_id", nullable = false, unique = true)
    private UUID ticketId;
    @Column(nullable = false)
    private int rating;
    private String comment;
    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;

    protected SupportFeedback() {}

    public SupportFeedback(UUID ticketId, int rating, String comment, Instant submittedAt) {
        this.id = UUID.randomUUID();
        this.ticketId = ticketId;
        this.rating = rating;
        this.comment = comment;
        this.submittedAt = submittedAt;
    }

    public UUID getId() { return id; }
    public UUID getTicketId() { return ticketId; }
    public int getRating() { return rating; }
    public String getComment() { return comment; }
    public Instant getSubmittedAt() { return submittedAt; }
}
