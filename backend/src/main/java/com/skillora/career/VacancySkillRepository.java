package com.skillora.career;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface VacancySkillRepository extends JpaRepository<VacancySkill, VacancySkill.Key> {
    List<VacancySkill> findByVacancyId(String vacancyId);
}
