package com.skillora.career;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TrainingResourceSkillRepository extends JpaRepository<TrainingResourceSkill, TrainingResourceSkill.Key> {
    List<TrainingResourceSkill> findByResourceId(String resourceId);
}
