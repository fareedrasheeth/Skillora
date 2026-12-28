package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "service_request")
public class ServiceRequest {
    @Id
    private String id;
    @Column(name = "professional_account_id")
    private UUID professionalAccountId;
    @Column(name = "service_category_id")
    private String serviceCategoryId;
    @Column(name = "customer_name", nullable = false)
    private String customerName;
    @Column(nullable = false)
    private String location;
    @Column(name = "distance_km")
    private Double distanceKm;
    @Column(name = "preferred_date", nullable = false)
    private String preferredDate;
    @Column(name = "preferred_time", nullable = false)
    private String preferredTime;
    @Column(nullable = false)
    private String title;
    @Column(nullable = false)
    private String description;
    @Column(nullable = false)
    private String urgency;
    @Column(name = "attachment_name")
    private String attachmentName;
    @Column(name = "attachment_file_id")
    private UUID attachmentFileId;
    @Column(nullable = false)
    private String status;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected ServiceRequest() {}

    public ServiceRequest(String id, UUID professionalAccountId, String serviceCategoryId, String customerName,
                          String location, Double distanceKm, String preferredDate, String preferredTime,
                          String title, String description, String urgency, String attachmentName,
                          UUID attachmentFileId, Instant now) {
        this.id = id;
        this.professionalAccountId = professionalAccountId;
        this.serviceCategoryId = serviceCategoryId;
        this.customerName = customerName;
        this.location = location;
        this.distanceKm = distanceKm;
        this.preferredDate = preferredDate;
        this.preferredTime = preferredTime;
        this.title = title;
        this.description = description;
        this.urgency = urgency;
        this.attachmentName = attachmentName;
        this.attachmentFileId = attachmentFileId;
        this.status = "OPEN";
        this.createdAt = now;
    }

    public String getId() { return id; }
    public UUID getProfessionalAccountId() { return professionalAccountId; }
    public String getServiceCategoryId() { return serviceCategoryId; }
    public String getCustomerName() { return customerName; }
    public String getLocation() { return location; }
    public Double getDistanceKm() { return distanceKm; }
    public String getPreferredDate() { return preferredDate; }
    public String getPreferredTime() { return preferredTime; }
    public String getTitle() { return title; }
    public String getDescription() { return description; }
    public String getUrgency() { return urgency; }
    public String getAttachmentName() { return attachmentName; }
    public UUID getAttachmentFileId() { return attachmentFileId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
}
