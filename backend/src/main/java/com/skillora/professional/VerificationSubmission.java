package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "verification_submission")
public class VerificationSubmission {
    @Id
    private UUID id;
    @Column(name = "account_id", nullable = false, unique = true)
    private UUID accountId;
    @Column(name = "legal_name", nullable = false)
    private String legalName;
    @Column(name = "identity_file_id", nullable = false)
    private UUID identityFileId;
    @Column(name = "trade_certificate_file_id", nullable = false)
    private UUID tradeCertificateFileId;
    @Column(nullable = false)
    private String status;
    @Column(name = "review_notes")
    private String reviewNotes;
    @Column(name = "submitted_at", nullable = false)
    private Instant submittedAt;
    @Column(name = "reviewed_at")
    private Instant reviewedAt;
    @Column(name = "reviewed_by")
    private UUID reviewedBy;
    @Version
    @Column(nullable = false)
    private long version;

    protected VerificationSubmission() {}

    public VerificationSubmission(UUID accountId, String legalName, UUID identityFileId,
                                  UUID tradeCertificateFileId, Instant now) {
        this.id = UUID.randomUUID();
        this.accountId = accountId;
        this.legalName = legalName;
        this.identityFileId = identityFileId;
        this.tradeCertificateFileId = tradeCertificateFileId;
        this.status = "PENDING";
        this.submittedAt = now;
    }

    public UUID getId() { return id; }
    public UUID getAccountId() { return accountId; }
    public String getLegalName() { return legalName; }
    public void setLegalName(String legalName) { this.legalName = legalName; }
    public UUID getIdentityFileId() { return identityFileId; }
    public void setIdentityFileId(UUID identityFileId) { this.identityFileId = identityFileId; }
    public UUID getTradeCertificateFileId() { return tradeCertificateFileId; }
    public void setTradeCertificateFileId(UUID tradeCertificateFileId) { this.tradeCertificateFileId = tradeCertificateFileId; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public String getReviewNotes() { return reviewNotes; }
    public void setReviewNotes(String reviewNotes) { this.reviewNotes = reviewNotes; }
    public Instant getSubmittedAt() { return submittedAt; }
    public void setSubmittedAt(Instant submittedAt) { this.submittedAt = submittedAt; }
    public Instant getReviewedAt() { return reviewedAt; }
    public void setReviewedAt(Instant reviewedAt) { this.reviewedAt = reviewedAt; }
    public UUID getReviewedBy() { return reviewedBy; }
    public void setReviewedBy(UUID reviewedBy) { this.reviewedBy = reviewedBy; }
    public long getVersion() { return version; }
}
