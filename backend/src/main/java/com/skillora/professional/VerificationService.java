package com.skillora.professional;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.files.FileAsset;
import com.skillora.files.FilePurpose;
import com.skillora.files.FileService;
import com.skillora.identity.security.AccessGuard;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.identity.security.Roles;
import com.skillora.notifications.NotificationCommand;
import com.skillora.notifications.NotificationService;
import com.skillora.platform.web.ApiException;
import java.time.Clock;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class VerificationService {

    public record SubmitCommand(String legalName, String identityFileId, String tradeCertificateFileId,
                                Long expectedVersion) {}

    public record ReviewCommand(String decision, String reviewNotes) {}

    private static final Set<String> VALID_DECISIONS = Set.of("APPROVED", "CORRECTION_REQUESTED", "REJECTED");

    private final VerificationSubmissionRepository submissions;
    private final ProfessionalProfileRepository profiles;
    private final FileService files;
    private final NotificationService notifications;
    private final AuditService audit;
    private final Clock clock;

    public VerificationService(VerificationSubmissionRepository submissions,
                               ProfessionalProfileRepository profiles, FileService files,
                               NotificationService notifications, AuditService audit, Clock clock) {
        this.submissions = submissions;
        this.profiles = profiles;
        this.files = files;
        this.notifications = notifications;
        this.audit = audit;
        this.clock = clock;
    }

    @Transactional(readOnly = true)
    public ProfessionalDtos.VerificationView getStatus(CurrentAccount current) {
        return submissions.findByAccountId(current.id())
                .map(this::toView)
                .orElseGet(() -> new ProfessionalDtos.VerificationView(
                        null, "", null, null, null, null, "not_submitted", "", null, null, 0L));
    }

    /** Returns true when this is a brand-new submission (201) vs resubmission (200). */
    @Transactional
    public SubmissionOutcome submit(CurrentAccount current, SubmitCommand cmd) {
        String legalName = cmd.legalName() == null ? "" : cmd.legalName().trim();
        Map<String, String> errors = new LinkedHashMap<>();
        if (legalName.isEmpty()) errors.put("legalName", "Enter your legal name as it appears on your documents.");
        UUID idFileId = tryParse(cmd.identityFileId());
        UUID tradeFileId = tryParse(cmd.tradeCertificateFileId());
        if (idFileId == null) errors.put("identityFileId", "An uploaded identity document file ID is required.");
        if (tradeFileId == null) errors.put("tradeCertificateFileId", "An uploaded trade certificate file ID is required.");
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        var now = clock.instant();
        VerificationSubmission existing = submissions.findByAccountId(current.id()).orElse(null);
        boolean created = existing == null;
        if (existing != null) {
            if (cmd.expectedVersion() != null && existing.getVersion() != cmd.expectedVersion()) {
                throw ApiException.conflict("STALE_VERSION", "The verification record was updated. Reload and try again.");
            }
            if ("APPROVED".equals(existing.getStatus())) {
                throw ApiException.conflict("ALREADY_APPROVED", "Your verification has already been approved.");
            }
        }

        VerificationSubmission target = existing != null
                ? existing
                : submissions.save(new VerificationSubmission(current.id(), legalName, idFileId, tradeFileId, now));

        files.attach(List.of(idFileId, tradeFileId), VerificationFileAccessPolicy.PARENT_TYPE, target.getId(),
                current, Set.of(FilePurpose.PROFESSIONAL_VERIFICATION));

        target.setLegalName(legalName);
        target.setIdentityFileId(idFileId);
        target.setTradeCertificateFileId(tradeFileId);
        target.setStatus("PENDING");
        target.setReviewNotes(null);
        target.setSubmittedAt(now);
        submissions.saveAndFlush(target);

        audit.record(AuditEntry.of("VERIFICATION_SUBMITTED")
                .target(VerificationFileAccessPolicy.PARENT_TYPE, target.getId()));
        return new SubmissionOutcome(created, toView(target));
    }

    public record SubmissionOutcome(boolean created, ProfessionalDtos.VerificationView view) {}

    /** Minimal stub review endpoint reserved for Zaara's Administration governance module. */
    @Transactional
    public ProfessionalDtos.VerificationView review(CurrentAccount admin, String submissionId, ReviewCommand cmd) {
        AccessGuard.requireRole(admin, Roles.ADMINISTRATOR);
        UUID id = tryParse(submissionId);
        if (id == null) throw ApiException.notFound();
        VerificationSubmission sub = submissions.findById(id).orElseThrow(ApiException::notFound);

        String decision = cmd.decision() == null ? "" : cmd.decision().trim().toUpperCase(Locale.ROOT);
        if (!VALID_DECISIONS.contains(decision)) {
            throw ApiException.validation("decision", "Decision must be APPROVED, CORRECTION_REQUESTED or REJECTED.");
        }
        String notes = cmd.reviewNotes() == null ? "" : cmd.reviewNotes().trim();
        var now = clock.instant();
        sub.setStatus(decision);
        sub.setReviewNotes(notes.isEmpty() ? null : notes);
        sub.setReviewedAt(now);
        sub.setReviewedBy(admin.id());
        submissions.saveAndFlush(sub);

        ProfessionalProfile profile = profiles.findById(sub.getAccountId())
                .orElseGet(() -> new ProfessionalProfile(sub.getAccountId(), now));
        profile.setVerified("APPROVED".equals(decision));
        profile.touch(now);
        profiles.save(profile);

        notifications.notify(NotificationCommand.inApp(
                sub.getAccountId(),
                "verification-" + sub.getId() + "-" + decision + "-" + now.toEpochMilli(),
                "VERIFICATION_" + decision,
                "Verification " + decision.toLowerCase(Locale.ROOT).replace('_', ' '),
                notes.isEmpty() ? "Your verification submission status has been updated." : notes,
                "verification",
                sub.getId().toString()));
        audit.record(AuditEntry.of("VERIFICATION_REVIEWED")
                .target(VerificationFileAccessPolicy.PARENT_TYPE, sub.getId())
                .reason(notes)
                .details("decision=" + decision));
        return toView(sub);
    }

    private ProfessionalDtos.VerificationView toView(VerificationSubmission s) {
        return new ProfessionalDtos.VerificationView(
                s.getId().toString(),
                s.getLegalName(),
                fileRef(s.getIdentityFileId()),
                fileRef(s.getTradeCertificateFileId()),
                s.getIdentityFileId().toString(),
                s.getTradeCertificateFileId().toString(),
                s.getStatus().toLowerCase(Locale.ROOT),
                s.getReviewNotes() == null ? "" : s.getReviewNotes(),
                s.getSubmittedAt(),
                s.getReviewedAt(),
                s.getVersion());
    }

    private ProfessionalDtos.FileRef fileRef(UUID id) {
        if (id == null) return null;
        FileAsset asset = files.find(id).orElse(null);
        return asset == null ? null
                : new ProfessionalDtos.FileRef(asset.getId().toString(), asset.getOriginalName(), asset.getSizeBytes());
    }

    private static UUID tryParse(String raw) {
        if (raw == null || raw.isBlank()) return null;
        try {
            return UUID.fromString(raw.trim());
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }
}
