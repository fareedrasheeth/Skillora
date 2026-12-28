package com.skillora.files;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "file_asset")
public class FileAsset {

    @Id
    private UUID id;
    @Column(name = "owner_account_id", nullable = false)
    private UUID ownerAccountId;
    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private FilePurpose purpose;
    @Column(name = "original_name", nullable = false)
    private String originalName;
    @Column(name = "content_type", nullable = false)
    private String contentType;
    @Column(name = "size_bytes", nullable = false)
    private long sizeBytes;
    @Column(nullable = false)
    private String sha256;
    @Column(name = "storage_key", nullable = false)
    private String storageKey;
    @Column(name = "parent_type")
    private String parentType;
    @Column(name = "parent_id")
    private String parentId;
    @Column(name = "created_at", nullable = false)
    private Instant createdAt;

    protected FileAsset() {}

    FileAsset(UUID id, UUID owner, FilePurpose purpose, String originalName, String contentType, long sizeBytes,
              String sha256, String storageKey, Instant now) {
        this.id = id;
        this.ownerAccountId = owner;
        this.purpose = purpose;
        this.originalName = originalName;
        this.contentType = contentType;
        this.sizeBytes = sizeBytes;
        this.sha256 = sha256;
        this.storageKey = storageKey;
        this.createdAt = now;
    }

    public UUID getId() { return id; }
    public UUID getOwnerAccountId() { return ownerAccountId; }
    public FilePurpose getPurpose() { return purpose; }
    public String getOriginalName() { return originalName; }
    public String getContentType() { return contentType; }
    public long getSizeBytes() { return sizeBytes; }
    public String getSha256() { return sha256; }
    public String getStorageKey() { return storageKey; }
    public String getParentType() { return parentType; }
    public String getParentId() { return parentId; }
    public Instant getCreatedAt() { return createdAt; }
    public boolean isAttached() { return parentType != null; }
    void attachTo(String parentType, String parentId) { this.parentType = parentType; this.parentId = parentId; }
}
