package com.skillora.professional;

import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ProfessionalSkillRepository extends JpaRepository<ProfessionalSkill, UUID> {
    List<ProfessionalSkill> findByAccountIdOrderByDisplayOrderAsc(UUID accountId);
    void deleteByAccountId(UUID accountId);
}
