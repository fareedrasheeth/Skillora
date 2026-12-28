package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "service_conversation_message")
public class ServiceConversationMessage {
    @Id
    private UUID id;
    @Column(name = "conversation_id", nullable = false)
    private String conversationId;
    @Column(name = "work_order_id", nullable = false)
    private String workOrderId;
    @Column(name = "sender_account_id", nullable = false)
    private UUID senderAccountId;
    @Column(name = "sender_role", nullable = false)
    private String senderRole;
    private String body;
    @Column(name = "file_ids")
    private String fileIds;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ServiceConversationMessage() {}

    public ServiceConversationMessage(String conversationId, String workOrderId, UUID senderAccountId,
                                      String senderRole, String body, String fileIds, Instant now) {
        this.id = UUID.randomUUID();
        this.conversationId = conversationId;
        this.workOrderId = workOrderId;
        this.senderAccountId = senderAccountId;
        this.senderRole = senderRole;
        this.body = body;
        this.fileIds = fileIds;
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public String getConversationId() { return conversationId; }
    public String getWorkOrderId() { return workOrderId; }
    public UUID getSenderAccountId() { return senderAccountId; }
    public String getSenderRole() { return senderRole; }
    public String getBody() { return body; }
    public String getFileIds() { return fileIds; }
    public Instant getCreatedAt() { return createdAt; }
}
