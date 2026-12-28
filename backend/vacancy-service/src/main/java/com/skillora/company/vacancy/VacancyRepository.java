package com.skillora.company.vacancy;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface VacancyRepository extends JpaRepository<Vacancy, UUID> {
    List<Vacancy> findByCompanyId(UUID companyId);
}
