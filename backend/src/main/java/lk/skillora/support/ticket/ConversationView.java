package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.UUID;

public record ConversationView(UUID id, UUID ticketId, long unreadCount,
                               @JsonInclude(JsonInclude.Include.NON_NULL) Instant lastMessageAt) {
}
