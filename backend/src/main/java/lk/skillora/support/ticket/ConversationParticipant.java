package lk.skillora.support.ticket;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;

import java.util.UUID;

@Entity
@Table(name = "conversation_participant")
public class ConversationParticipant {
    @Embeddable
    public record Id(UUID conversationId, UUID accountId) {
    }

    @EmbeddedId
    private Id id;

    private long lastReadSequence;

    protected ConversationParticipant() {
    }

    public ConversationParticipant(UUID conversationId, UUID accountId) {
        id = new Id(conversationId, accountId);
    }

    public Id getId() {
        return id;
    }

    public long getLastReadSequence() {
        return lastReadSequence;
    }
}
