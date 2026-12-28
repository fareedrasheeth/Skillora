package com.skillora.professional;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SkillAliasRepository extends JpaRepository<SkillAlias, String> {
    List<SkillAlias> findBySkillId(String skillId);
}
