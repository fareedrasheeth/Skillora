package com.skillora.career;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;

@Entity
@Table(name = "vacancy")
public class Vacancy {
    @Id
    private String id;
    @Column(nullable = false)
    private String title;
    @Column(name = "company_name", nullable = false)
    private String companyName;
    @Column(name = "company_verified", nullable = false)
    private boolean companyVerified;
    @Column(name = "company_active", nullable = false)
    private boolean companyActive;
    @Column(nullable = false)
    private String location;
    @Column(name = "employment_type", nullable = false)
    private String employmentType;
    @Column(nullable = false)
    private String workplace;
    @Column(nullable = false)
    private String summary;
    @Column(nullable = false)
    private String qualification;
    @Column(nullable = false)
    private String experience;
    @Column(name = "closing_date", nullable = false)
    private String closingDate;
    @Column(name = "skills_specified", nullable = false)
    private boolean skillsSpecified;
    @Column(name = "mandatory_qualification_required", nullable = false)
    private boolean mandatoryQualificationRequired;
    @Column(nullable = false)
    private String status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected Vacancy() {}

    public String getId() { return id; }
    public String getTitle() { return title; }
    public String getCompanyName() { return companyName; }
    public boolean isCompanyVerified() { return companyVerified; }
    public boolean isCompanyActive() { return companyActive; }
    public String getLocation() { return location; }
    public String getEmploymentType() { return employmentType; }
    public String getWorkplace() { return workplace; }
    public String getSummary() { return summary; }
    public String getQualification() { return qualification; }
    public String getExperience() { return experience; }
    public String getClosingDate() { return closingDate; }
    public boolean isSkillsSpecified() { return skillsSpecified; }
    public boolean isMandatoryQualificationRequired() { return mandatoryQualificationRequired; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
