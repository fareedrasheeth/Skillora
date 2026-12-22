package lk.skillora.support.ticket;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.repository.Repository;

import java.util.UUID;

interface ConversationMessageRepository extends Repository<ConversationMessage, UUID> {
    Page<ConversationMessage> findByConversationIdOrderByMessageSequenceAsc(UUID conversationId, Pageable page);
}
