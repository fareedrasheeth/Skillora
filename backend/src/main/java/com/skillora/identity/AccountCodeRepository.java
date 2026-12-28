package com.skillora.identity;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AccountCodeRepository extends JpaRepository<AccountCode, UUID> {
    List<AccountCode> findByAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(UUID accountId, String purpose);
}
