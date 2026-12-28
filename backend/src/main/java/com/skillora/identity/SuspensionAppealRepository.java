package com.skillora.identity;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SuspensionAppealRepository extends JpaRepository<SuspensionAppeal, UUID> {
    boolean existsByAccountIdAndSuspensionRefAndStatus(UUID accountId, String suspensionRef, String status);
}
