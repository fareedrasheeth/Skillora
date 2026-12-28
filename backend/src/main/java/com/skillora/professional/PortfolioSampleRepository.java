package com.skillora.professional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PortfolioSampleRepository extends JpaRepository<PortfolioSample, UUID> {
    List<PortfolioSample> findByAccountIdOrderByCreatedAtAscIdAsc(UUID accountId);
    Optional<PortfolioSample> findByIdAndAccountId(UUID id, UUID accountId);
}
