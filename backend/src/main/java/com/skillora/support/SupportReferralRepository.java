package com.skillora.support;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportReferralRepository extends JpaRepository<SupportReferral, UUID> {
    Page<SupportReferral> findByTicketId(UUID ticketId, Pageable pageable);
    List<SupportReferral> findByTicketIdOrderByCreatedAtAsc(UUID ticketId);
}
