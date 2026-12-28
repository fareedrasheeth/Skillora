package com.skillora.professional;

import java.util.List;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface ServiceRequestRepository extends JpaRepository<ServiceRequest, String> {
    @Query("SELECT sr FROM ServiceRequest sr WHERE sr.professionalAccountId = :accountId "
            + "OR (sr.professionalAccountId IS NULL AND :categoryId IS NOT NULL AND sr.serviceCategoryId = :categoryId)")
    Page<ServiceRequest> findVisibleForProfessional(@Param("accountId") UUID accountId,
                                                    @Param("categoryId") String categoryId,
                                                    Pageable pageable);

    @Query("SELECT sr FROM ServiceRequest sr WHERE sr.professionalAccountId = :accountId "
            + "OR (sr.professionalAccountId IS NULL AND :categoryId IS NOT NULL AND sr.serviceCategoryId = :categoryId) "
            + "ORDER BY sr.createdAt DESC, sr.id ASC")
    List<ServiceRequest> findAllVisibleForProfessional(@Param("accountId") UUID accountId,
                                                       @Param("categoryId") String categoryId);
}
