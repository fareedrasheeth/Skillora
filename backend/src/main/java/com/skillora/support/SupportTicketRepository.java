package com.skillora.support;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketRepository extends JpaRepository<SupportTicket, UUID> {
    Page<SupportTicket> findByRequesterAccountId(UUID requesterAccountId, Pageable pageable);
    Optional<SupportTicket> findByIdAndRequesterAccountId(UUID id, UUID requesterAccountId);
}
