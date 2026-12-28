package com.skillora.professional;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;

@RestController
public class VerificationController {

    public record SubmitVerificationRequest(String legalName, String identityFileId, String tradeCertificateFileId,
                                            Long expectedVersion) {}

    public record ReviewVerificationRequest(String decision, String reviewNotes) {}

    private final VerificationService verification;
    private final IdempotencyService idempotency;

    public VerificationController(VerificationService verification, IdempotencyService idempotency) {
        this.verification = verification;
        this.idempotency = idempotency;
    }

    @GetMapping("/professionals/me/verification")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ProfessionalDtos.VerificationView getStatus(CurrentAccount current) {
        return verification.getStatus(current);
    }

    @PostMapping("/professionals/me/verification")
    @PreAuthorize("hasRole('PROFESSIONAL')")
    public ResponseEntity<ProfessionalDtos.VerificationView> submit(
            CurrentAccount current,
            @RequestBody SubmitVerificationRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        boolean[] created = {false};
        ProfessionalDtos.VerificationView view = idempotency.execute(
                current.id().toString(),
                "professional-verification",
                key,
                idempotency.fingerprint(req.legalName(), req.identityFileId(), req.tradeCertificateFileId(),
                        req.expectedVersion()),
                ProfessionalDtos.VerificationView.class,
                () -> {
                    var out = verification.submit(current, new VerificationService.SubmitCommand(
                            req.legalName(), req.identityFileId(), req.tradeCertificateFileId(), req.expectedVersion()));
                    created[0] = out.created();
                    return out.view();
                });
        return ResponseEntity.status(created[0] ? HttpStatus.CREATED : HttpStatus.OK).body(view);
    }

    /** Minimal stub review endpoint reserved for Zaara's Administration module. */
    @PostMapping("/admin/verifications/{id}/review")
    @PreAuthorize("hasRole('ADMINISTRATOR')")
    public ProfessionalDtos.VerificationView review(CurrentAccount admin, @PathVariable String id,
                                                    @RequestBody ReviewVerificationRequest req) {
        return verification.review(admin, id, new VerificationService.ReviewCommand(req.decision(), req.reviewNotes()));
    }
}
