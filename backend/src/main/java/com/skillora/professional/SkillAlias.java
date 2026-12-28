package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "skill_alias")
public class SkillAlias {
    @Id
    private String alias;
    @Column(name = "skill_id", nullable = false)
    private String skillId;

    protected SkillAlias() {}

    public String getAlias() { return alias; }
    public String getSkillId() { return skillId; }
}
