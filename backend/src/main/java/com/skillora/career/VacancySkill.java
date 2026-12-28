package com.skillora.career;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.util.Objects;

@Entity
@Table(name = "vacancy_skill")
@IdClass(VacancySkill.Key.class)
public class VacancySkill {

    public static class Key implements Serializable {
        public String vacancyId;
        public String skillId;
        public String groupType;

        public Key() {}
        public Key(String vacancyId, String skillId, String groupType) {
            this.vacancyId = vacancyId;
            this.skillId = skillId;
            this.groupType = groupType;
        }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key k)) return false;
            return Objects.equals(vacancyId, k.vacancyId) && Objects.equals(skillId, k.skillId)
                    && Objects.equals(groupType, k.groupType);
        }
        @Override public int hashCode() { return Objects.hash(vacancyId, skillId, groupType); }
    }

    @Id @Column(name = "vacancy_id") private String vacancyId;
    @Id @Column(name = "skill_id") private String skillId;
    @Id @Column(name = "group_type") private String groupType;
    @Column(name = "skill_name", nullable = false) private String skillName;

    protected VacancySkill() {}

    public String getVacancyId() { return vacancyId; }
    public String getSkillId() { return skillId; }
    public String getGroupType() { return groupType; }
    public String getSkillName() { return skillName; }
}
