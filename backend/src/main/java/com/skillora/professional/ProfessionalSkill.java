package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "professional_skill")
public class ProfessionalSkill {
    @Id
    private UUID id;
    @Column(name = "account_id", nullable = false)
    private UUID accountId;
    @Column(name = "skill_name", nullable = false)
    private String skillName;
    @Column(name = "canonical_skill_id")
    private String canonicalSkillId;
    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    protected ProfessionalSkill() {}

    public ProfessionalSkill(UUID accountId, String skillName, String canonicalSkillId, int displayOrder) {
        this.id = UUID.randomUUID();
        this.accountId = accountId;
        this.skillName = skillName;
        this.canonicalSkillId = canonicalSkillId;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public UUID getAccountId() { return accountId; }
    public String getSkillName() { return skillName; }
    public String getCanonicalSkillId() { return canonicalSkillId; }
    public int getDisplayOrder() { return displayOrder; }
}
