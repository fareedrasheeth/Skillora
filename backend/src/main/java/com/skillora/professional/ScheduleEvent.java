package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "schedule_event")
public class ScheduleEvent {
    @Id
    private String id;
    @Column(name = "professional_account_id", nullable = false)
    private UUID professionalAccountId;
    @Column(nullable = false)
    private String kind;
    @Column(name = "day_of_week", nullable = false)
    private String dayOfWeek;
    @Column(name = "event_date", nullable = false)
    private String eventDate;
    @Column(name = "start_time", nullable = false)
    private String startTime;
    @Column(name = "end_time", nullable = false)
    private String endTime;
    @Column(name = "start_minutes", nullable = false)
    private int startMinutes;
    @Column(name = "end_minutes", nullable = false)
    private int endMinutes;
    @Column(name = "duration_minutes", nullable = false)
    private int durationMinutes;
    @Column(nullable = false)
    private String title;
    @Column(name = "customer_name")
    private String customerName;
    private String location;
    private String detail;
    private String status;
    @Column(name = "quote_id")
    private UUID quoteId;
    @Column(name = "work_order_id")
    private String workOrderId;
    private String reason;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ScheduleEvent() {}

    public ScheduleEvent(String id, UUID professionalAccountId, String kind, String dayOfWeek, String eventDate,
                         String startTime, String endTime, int startMinutes, int endMinutes,
                         String title, String customerName, String location, String detail, String status,
                         UUID quoteId, Instant now) {
        this.id = id;
        this.professionalAccountId = professionalAccountId;
        this.kind = kind;
        this.dayOfWeek = dayOfWeek;
        this.eventDate = eventDate;
        this.startTime = startTime;
        this.endTime = endTime;
        this.startMinutes = startMinutes;
        this.endMinutes = endMinutes;
        this.durationMinutes = endMinutes - startMinutes;
        this.title = title;
        this.customerName = customerName;
        this.location = location;
        this.detail = detail;
        this.status = status;
        this.quoteId = quoteId;
        this.createdAt = now;
        this.updatedAt = now;
    }

    public String getId() { return id; }
    public UUID getProfessionalAccountId() { return professionalAccountId; }
    public String getKind() { return kind; }
    public String getDayOfWeek() { return dayOfWeek; }
    public void setDayOfWeek(String dayOfWeek) { this.dayOfWeek = dayOfWeek; }
    public String getEventDate() { return eventDate; }
    public void setEventDate(String eventDate) { this.eventDate = eventDate; }
    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }
    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }
    public int getStartMinutes() { return startMinutes; }
    public void setStartMinutes(int startMinutes) { this.startMinutes = startMinutes; }
    public int getEndMinutes() { return endMinutes; }
    public void setEndMinutes(int endMinutes) { this.endMinutes = endMinutes; }
    public int getDurationMinutes() { return durationMinutes; }
    public void setDurationMinutes(int durationMinutes) { this.durationMinutes = durationMinutes; }
    public String getTitle() { return title; }
    public String getCustomerName() { return customerName; }
    public String getLocation() { return location; }
    public String getDetail() { return detail; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public UUID getQuoteId() { return quoteId; }
    public String getWorkOrderId() { return workOrderId; }
    public void setWorkOrderId(String workOrderId) { this.workOrderId = workOrderId; }
    public String getReason() { return reason; }
    public void setReason(String reason) { this.reason = reason; }
    public long getVersion() { return version; }
    public Instant getCreatedAt() { return createdAt; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
