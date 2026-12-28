package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_message")
public class SupportMessage {
    @Id
    private UUID id;
    @Column(name = "ticket_id", nullable = false)
    private UUID ticketId;
    @Column(name = "sequence_no", nullable = false)
    private int sequenceNo;
    @Column(name = "sender_account_id", nullable = false)
    private UUID senderAccountId;
    @Column(name = "sender_role", nullable = false)
    private String senderRole;
    private String body;
    @Column(name = "file_ids")
    private String fileIds;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SupportMessage() {}

    public SupportMessage(UUID ticketId, int sequenceNo, UUID senderAccountId, String senderRole, String body,
                          String fileIds, Instant now) {
        this.id = UUID.randomUUID();
        this.ticketId = ticketId;
        this.sequenceNo = sequenceNo;
        this.senderAccountId = senderAccountId;
        this.senderRole = senderRole;
        this.body = body;
        this.fileIds = fileIds;
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public UUID getTicketId() { return ticketId; }
    public int getSequenceNo() { return sequenceNo; }
    public UUID getSenderAccountId() { return senderAccountId; }
    public String getSenderRole() { return senderRole; }
    public String getBody() { return body; }
    public String getFileIds() { return fileIds; }
    public Instant getCreatedAt() { return createdAt; }
}
