package com.skillora.professional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface QuotationRepository extends JpaRepository<Quotation, UUID> {
    Optional<Quotation> findByServiceRequestIdAndProfessionalAccountId(String serviceRequestId, UUID accountId);
    Optional<Quotation> findByIdAndProfessionalAccountId(UUID id, UUID accountId);
    List<Quotation> findByProfessionalAccountId(UUID accountId);
    long countByServiceRequestIdAndProfessionalAccountId(String serviceRequestId, UUID accountId);
}
