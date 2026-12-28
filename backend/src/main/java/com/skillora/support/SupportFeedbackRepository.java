package com.skillora.support;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportFeedbackRepository extends JpaRepository<SupportFeedback, UUID> {
    Optional<SupportFeedback> findByTicketId(UUID ticketId);
    boolean existsByTicketId(UUID ticketId);
}
