package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "canonical_skill")
public class CanonicalSkill {
    @Id
    private String id;
    @Column(nullable = false)
    private String name;
    @Column(name = "category_id")
    private String categoryId;
    @Column(nullable = false)
    private boolean active;

    protected CanonicalSkill() {}

    public String getId() { return id; }
    public String getName() { return name; }
    public String getCategoryId() { return categoryId; }
    public boolean isActive() { return active; }
}
