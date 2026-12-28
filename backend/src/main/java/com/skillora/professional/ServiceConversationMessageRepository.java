package com.skillora.professional;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ServiceConversationMessageRepository extends JpaRepository<ServiceConversationMessage, UUID> {
    Page<ServiceConversationMessage> findByConversationId(String conversationId, Pageable pageable);
    List<ServiceConversationMessage> findByConversationIdOrderByCreatedAtAscIdAsc(String conversationId);
}
