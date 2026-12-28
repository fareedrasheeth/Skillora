package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "professional_profile")
public class ProfessionalProfile {
    @Id
    @Column(name = "account_id")
    private UUID accountId;
    @Column(name = "service_category_id")
    private String serviceCategoryId;
    @Column(name = "service_category_name")
    private String serviceCategoryName;
    @Column(name = "service_areas")
    private String serviceAreas;
    @Column(nullable = false)
    private boolean verified;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProfessionalProfile() {}

    public ProfessionalProfile(UUID accountId, Instant now) {
        this.accountId = accountId;
        this.verified = false;
        this.updatedAt = now;
    }

    public UUID getAccountId() { return accountId; }
    public String getServiceCategoryId() { return serviceCategoryId; }
    public void setServiceCategoryId(String serviceCategoryId) { this.serviceCategoryId = serviceCategoryId; }
    public String getServiceCategoryName() { return serviceCategoryName; }
    public void setServiceCategoryName(String serviceCategoryName) { this.serviceCategoryName = serviceCategoryName; }
    public String getServiceAreas() { return serviceAreas; }
    public void setServiceAreas(String serviceAreas) { this.serviceAreas = serviceAreas; }
    public boolean isVerified() { return verified; }
    public void setVerified(boolean verified) { this.verified = verified; }
    public long getVersion() { return version; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
