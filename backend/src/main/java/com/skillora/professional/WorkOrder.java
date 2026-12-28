package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "work_order")
public class WorkOrder {
    @Id
    private String id;
    @Column(name = "professional_account_id", nullable = false)
    private UUID professionalAccountId;
    @Column(name = "booking_id")
    private String bookingId;
    @Column(name = "quote_id")
    private UUID quoteId;
    @Column(name = "conversation_id", nullable = false, unique = true)
    private String conversationId;
    @Column(nullable = false)
    private String title;
    @Column(nullable = false)
    private String status;
    @Column(name = "customer_name", nullable = false)
    private String customerName;
    @Column(nullable = false)
    private String location;
    @Column(nullable = false)
    private String address;
    @Column(name = "service_date", nullable = false)
    private String serviceDate;
    @Column(name = "time_range", nullable = false)
    private String timeRange;
    @Column(nullable = false)
    private String summary;
    @Column(name = "agreed_total", nullable = false)
    private long agreedTotal;
    @Column(nullable = false)
    private String warranty;
    @Column(name = "completion_summary")
    private String completionSummary;
    @Column(name = "completion_parts_used")
    private String completionPartsUsed;
    @Column(name = "completion_evidence_file_id")
    private UUID completionEvidenceFileId;
    @Column(name = "completion_submitted_at")
    private Instant completionSubmittedAt;
    @Column(name = "completion_revision")
    private Integer completionRevision;
    @Column(name = "correction_request")
    private String correctionRequest;
    @Column(name = "completed_at")
    private Instant completedAt;
    @Column(name = "customer_rating")
    private Integer customerRating;
    @Column(name = "customer_review")
    private String customerReview;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected WorkOrder() {}

    public WorkOrder(String id, UUID professionalAccountId, String bookingId, UUID quoteId, String conversationId,
                     String title, String status, String customerName, String location, String address,
                     String serviceDate, String timeRange, String summary, long agreedTotal, String warranty,
                     Instant now) {
        this.id = id;
        this.professionalAccountId = professionalAccountId;
        this.bookingId = bookingId;
        this.quoteId = quoteId;
        this.conversationId = conversationId;
        this.title = title;
        this.status = status;
        this.customerName = customerName;
        this.location = location;
        this.address = address;
        this.serviceDate = serviceDate;
        this.timeRange = timeRange;
        this.summary = summary;
        this.agreedTotal = agreedTotal;
        this.warranty = warranty;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public String getId() { return id; }
    public UUID getProfessionalAccountId() { return professionalAccountId; }
    public String getBookingId() { return bookingId; }
    public UUID getQuoteId() { return quoteId; }
    public String getConversationId() { return conversationId; }
    public String getTitle() { return title; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getCustomerName() { return customerName; }
    public String getLocation() { return location; }
    public String getAddress() { return address; }
    public String getServiceDate() { return serviceDate; }
    public void setServiceDate(String serviceDate) { this.serviceDate = serviceDate; }
    public String getTimeRange() { return timeRange; }
    public void setTimeRange(String timeRange) { this.timeRange = timeRange; }
    public String getSummary() { return summary; }
    public long getAgreedTotal() { return agreedTotal; }
    public String getWarranty() { return warranty; }
    public String getCompletionSummary() { return completionSummary; }
    public void setCompletionSummary(String completionSummary) { this.completionSummary = completionSummary; }
    public String getCompletionPartsUsed() { return completionPartsUsed; }
    public void setCompletionPartsUsed(String completionPartsUsed) { this.completionPartsUsed = completionPartsUsed; }
    public UUID getCompletionEvidenceFileId() { return completionEvidenceFileId; }
    public void setCompletionEvidenceFileId(UUID completionEvidenceFileId) { this.completionEvidenceFileId = completionEvidenceFileId; }
    public Instant getCompletionSubmittedAt() { return completionSubmittedAt; }
    public void setCompletionSubmittedAt(Instant completionSubmittedAt) { this.completionSubmittedAt = completionSubmittedAt; }
    public Integer getCompletionRevision() { return completionRevision; }
    public void setCompletionRevision(Integer completionRevision) { this.completionRevision = completionRevision; }
    public String getCorrectionRequest() { return correctionRequest; }
    public void setCorrectionRequest(String correctionRequest) { this.correctionRequest = correctionRequest; }
    public Instant getCompletedAt() { return completedAt; }
    public void setCompletedAt(Instant completedAt) { this.completedAt = completedAt; }
    public Integer getCustomerRating() { return customerRating; }
    public void setCustomerRating(Integer customerRating) { this.customerRating = customerRating; }
    public String getCustomerReview() { return customerReview; }
    public void setCustomerReview(String customerReview) { this.customerReview = customerReview; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
