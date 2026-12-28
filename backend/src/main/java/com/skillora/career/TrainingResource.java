package com.skillora.career;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "training_resource")
public class TrainingResource {
    @Id
    private String id;
    @Column(nullable = false)
    private String title;
    @Column(nullable = false)
    private String provider;
    private String url;
    @Column(nullable = false)
    private String language;
    @Column(name = "cost_category", nullable = false)
    private String costCategory;
    @Column(name = "last_reviewed_date", nullable = false)
    private String lastReviewedDate;
    @Column(nullable = false)
    private boolean active;
    @Column(nullable = false)
    private boolean reviewed;

    protected TrainingResource() {}

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getProvider() { return provider; }
    public String getUrl() { return url; }
    public String getLanguage() { return language; }
    public String getCostCategory() { return costCategory; }
    public String getLastReviewedDate() { return lastReviewedDate; }
    public boolean isActive() { return active; }
    public boolean isReviewed() { return reviewed; }
}
