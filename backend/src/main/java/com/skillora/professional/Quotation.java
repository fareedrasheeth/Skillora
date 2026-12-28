package com.skillora.professional;

import jakarta.persistence.CascadeType;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.OneToMany;
import jakarta.persistence.OrderBy;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "quotation")
public class Quotation {
    @Id
    private UUID id;
    @Column(name = "service_request_id", nullable = false)
    private String serviceRequestId;
    @Column(name = "professional_account_id", nullable = false)
    private UUID professionalAccountId;
    @Column(nullable = false)
    private String status;
    @Column(nullable = false)
    private String warranty;
    @Column(name = "total_amount", nullable = false)
    private long totalAmount;
    @Column(name = "booking_id")
    private String bookingId;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @OneToMany(mappedBy = "quotation", cascade = CascadeType.ALL, orphanRemoval = true, fetch = FetchType.EAGER)
    @OrderBy("displayOrder ASC")
    private List<QuotationItem> items = new ArrayList<>();

    protected Quotation() {}

    public Quotation(String serviceRequestId, UUID professionalAccountId, String warranty, long totalAmount, Instant now) {
        this.id = UUID.randomUUID();
        this.serviceRequestId = serviceRequestId;
        this.professionalAccountId = professionalAccountId;
        this.status = "SENT";
        this.warranty = warranty;
        this.totalAmount = totalAmount;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public UUID getId() { return id; }
    public String getServiceRequestId() { return serviceRequestId; }
    public UUID getProfessionalAccountId() { return professionalAccountId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getWarranty() { return warranty; }
    public void setWarranty(String warranty) { this.warranty = warranty; }
    public long getTotalAmount() { return totalAmount; }
    public void setTotalAmount(long totalAmount) { this.totalAmount = totalAmount; }
    public String getBookingId() { return bookingId; }
    public void setBookingId(String bookingId) { this.bookingId = bookingId; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
    public List<QuotationItem> getItems() { return items; }
}
