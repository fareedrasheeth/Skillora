package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record MessageView(UUID id, long sequence, UUID senderId, Instant sentAt,
                          @JsonInclude(JsonInclude.Include.NON_NULL) String body, List<UUID> fileIds) {

    static MessageView from(ConversationMessage message) {
        return new MessageView(message.getId(), message.getMessageSequence(), message.getSenderAccountId(),
                message.getSentAt(), message.getBody(), message.getFileIds());
    }
}
