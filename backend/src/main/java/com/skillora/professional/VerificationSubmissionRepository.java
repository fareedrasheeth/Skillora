package com.skillora.professional;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VerificationSubmissionRepository extends JpaRepository<VerificationSubmission, UUID> {
    Optional<VerificationSubmission> findByAccountId(UUID accountId);
}
