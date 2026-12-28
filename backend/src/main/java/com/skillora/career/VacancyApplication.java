package com.skillora.career;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "vacancy_application")
public class VacancyApplication {
    @Id
    private UUID id;
    @Column(name = "vacancy_id", nullable = false)
    private String vacancyId;
    @Column(name = "professional_account_id", nullable = false)
    private UUID professionalAccountId;
    @Column(name = "professional_name", nullable = false)
    private String professionalName;
    @Column(nullable = false)
    private String motivation;
    @Column(nullable = false)
    private String status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected VacancyApplication() {}

    public VacancyApplication(String vacancyId, UUID professionalAccountId, String professionalName,
                              String motivation, Instant now) {
        this.id = UUID.randomUUID();
        this.vacancyId = vacancyId;
        this.professionalAccountId = professionalAccountId;
        this.professionalName = professionalName;
        this.motivation = motivation;
        this.status = "SUBMITTED";
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public String getVacancyId() { return vacancyId; }
    public UUID getProfessionalAccountId() { return professionalAccountId; }
    public String getProfessionalName() { return professionalName; }
    public String getMotivation() { return motivation; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
