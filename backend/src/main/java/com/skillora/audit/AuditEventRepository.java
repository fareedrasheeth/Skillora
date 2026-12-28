package com.skillora.audit;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AuditEventRepository extends JpaRepository<AuditEvent, UUID> {
    java.util.List<AuditEvent> findByOperationOrderByCreatedAtAsc(String operation);
}
