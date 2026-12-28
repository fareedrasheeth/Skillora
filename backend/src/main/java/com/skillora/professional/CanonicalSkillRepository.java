package com.skillora.professional;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CanonicalSkillRepository extends JpaRepository<CanonicalSkill, String> {
    List<CanonicalSkill> findByActiveTrueOrderByNameAsc();
}
