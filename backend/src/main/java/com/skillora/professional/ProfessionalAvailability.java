package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "professional_availability")
public class ProfessionalAvailability {
    @Id
    @Column(name = "account_id")
    private UUID accountId;
    @Column(name = "days_csv", nullable = false)
    private String daysCsv;
    @Column(name = "start_time", nullable = false)
    private String startTime;
    @Column(name = "end_time", nullable = false)
    private String endTime;
    @Column(name = "repeat_weekly", nullable = false)
    private boolean repeatWeekly;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    protected ProfessionalAvailability() {}

    public ProfessionalAvailability(UUID accountId, String daysCsv, String startTime, String endTime,
                                    boolean repeatWeekly, Instant now) {
        this.accountId = accountId;
        this.daysCsv = daysCsv;
        this.startTime = startTime;
        this.endTime = endTime;
        this.repeatWeekly = repeatWeekly;
        this.updatedAt = now;
    }

    public UUID getAccountId() { return accountId; }
    public String getDaysCsv() { return daysCsv; }
    public void setDaysCsv(String daysCsv) { this.daysCsv = daysCsv; }
    public String getStartTime() { return startTime; }
    public void setStartTime(String startTime) { this.startTime = startTime; }
    public String getEndTime() { return endTime; }
    public void setEndTime(String endTime) { this.endTime = endTime; }
    public boolean isRepeatWeekly() { return repeatWeekly; }
    public void setRepeatWeekly(boolean repeatWeekly) { this.repeatWeekly = repeatWeekly; }
    public long getVersion() { return version; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void touch(Instant now) { this.updatedAt = now; }
}
