package com.skillora.identity;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "suspension_appeal")
public class SuspensionAppeal {

    @Id
    private UUID id;
    @Column(name = "account_id", nullable = false)
    private UUID accountId;
    @Column(name = "suspension_ref", nullable = false)
    private String suspensionRef;
    @Column(nullable = false)
    private String grounds;
    @Column(name = "file_ids")
    private String fileIds;
    @Column(nullable = false)
    private String status;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected SuspensionAppeal() {}

    public SuspensionAppeal(UUID accountId, String suspensionRef, String grounds, String fileIds, Instant now) {
        this.id = UUID.randomUUID();
        this.accountId = accountId;
        this.suspensionRef = suspensionRef;
        this.grounds = grounds;
        this.fileIds = fileIds;
        this.status = "SUBMITTED";
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public UUID getAccountId() { return accountId; }
    public String getSuspensionRef() { return suspensionRef; }
    public String getGrounds() { return grounds; }
    public String getFileIds() { return fileIds; }
    public String getStatus() { return status; }
    public Instant getCreatedAt() { return createdAt; }
}
