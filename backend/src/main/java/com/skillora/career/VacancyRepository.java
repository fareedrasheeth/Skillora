package com.skillora.career;

import java.util.List;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VacancyRepository extends JpaRepository<Vacancy, String> {
    Page<Vacancy> findByStatusAndCompanyVerifiedTrueAndCompanyActiveTrue(String status, Pageable pageable);
    List<Vacancy> findByStatusAndCompanyVerifiedTrueAndCompanyActiveTrueOrderByIdAsc(String status);
}
