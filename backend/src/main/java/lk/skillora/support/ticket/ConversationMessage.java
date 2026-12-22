package lk.skillora.support.ticket;

import jakarta.persistence.CollectionTable;
import jakarta.persistence.Column;
import jakarta.persistence.ElementCollection;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OrderColumn;
import jakarta.persistence.Table;
import org.hibernate.annotations.BatchSize;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Immutable;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Immutable
@Table(name = "message")
public class ConversationMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID conversationId;
    private long messageSequence;
    private UUID senderAccountId;
    private String requestKey;
    private String body;
    private boolean requestAdditionalInfo;

    @CreationTimestamp
    private Instant sentAt;

    @ElementCollection
    @BatchSize(size = 100)
    @CollectionTable(name = "message_attachment", joinColumns = @JoinColumn(name = "message_id"))
    @Column(name = "file_id", nullable = false)
    @OrderColumn(name = "file_position")
    @Immutable
    private List<UUID> fileIds = new ArrayList<>();

    protected ConversationMessage() {
    }

    public ConversationMessage(UUID conversationId, long messageSequence, UUID senderAccountId,
                               String requestKey, String body, boolean requestAdditionalInfo, List<UUID> fileIds) {
        this.conversationId = conversationId;
        this.messageSequence = messageSequence;
        this.senderAccountId = senderAccountId;
        this.requestKey = requestKey;
        this.body = body == null || body.isBlank() ? null : body.strip();
        this.requestAdditionalInfo = requestAdditionalInfo;
        this.fileIds.addAll(fileIds);

        if (this.body == null && requestAdditionalInfo) {
            throw new IllegalArgumentException("An information request requires a message.");
        }
        if (this.body == null && this.fileIds.isEmpty()) {
            throw new IllegalArgumentException("A message requires text or an attachment.");
        }
    }

    public UUID getId() {
        return id;
    }

    public UUID getConversationId() {
        return conversationId;
    }

    public long getMessageSequence() {
        return messageSequence;
    }

    public UUID getSenderAccountId() {
        return senderAccountId;
    }

    public String getRequestKey() {
        return requestKey;
    }

    public String getBody() {
        return body;
    }

    public boolean isRequestAdditionalInfo() {
        return requestAdditionalInfo;
    }

    public Instant getSentAt() {
        return sentAt;
    }

    public List<UUID> getFileIds() {
        return List.copyOf(fileIds);
    }
}
