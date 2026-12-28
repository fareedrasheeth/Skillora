package com.skillora.career;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "training_resource_skill")
@IdClass(TrainingResourceSkill.Key.class)
public class TrainingResourceSkill {
    public static class Key implements Serializable {
        public String resourceId;
        public String skillId;
        public Key() {}
        public Key(String resourceId, String skillId) { this.resourceId = resourceId; this.skillId = skillId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key k)) return false;
            return Objects.equals(resourceId, k.resourceId) && Objects.equals(skillId, k.skillId);
        }
        @Override public int hashCode() { return Objects.hash(resourceId, skillId); }
    }

    @Id @Column(name = "resource_id") private String resourceId;
    @Id @Column(name = "skill_id") private String skillId;

    protected TrainingResourceSkill() {}

    public String getResourceId() { return resourceId; }
    public String getSkillId() { return skillId; }
}
