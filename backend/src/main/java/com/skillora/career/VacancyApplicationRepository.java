package com.skillora.career;

import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VacancyApplicationRepository extends JpaRepository<VacancyApplication, UUID> {
    Page<VacancyApplication> findByProfessionalAccountId(UUID accountId, Pageable pageable);
    boolean existsByVacancyIdAndProfessionalAccountId(String vacancyId, UUID accountId);
}
