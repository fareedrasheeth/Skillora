package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
class ReferralController {
    private static final String REFERRALS = "/api/v1/support/tickets/{id}/referrals";
    private static final String ADMIN = "/api/v1/admin/support-referrals/{id}";
    private final ReferralService referrals;

    ReferralController(ReferralService referrals) {
        this.referrals = referrals;
    }

    @PostMapping(REFERRALS)
    @ResponseStatus(HttpStatus.CREATED)
    ReferralService.Summary submit(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                   @Valid @RequestBody ReferralCreate request) {
        return referrals.submit(TicketRequester.from(jwt), id, request);
    }

    @GetMapping(REFERRALS + "/evidence")
    TicketQueryService.TicketPage<TicketAttachmentService.Evidence> evidence(
            @AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
            @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size) {
        return referrals.evidence(TicketRequester.from(jwt), id, page, size);
    }

    @GetMapping(REFERRALS)
    ReferralService.Page list(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                              @RequestParam(defaultValue = "0") int page, @RequestParam(defaultValue = "20") int size,
                              @RequestHeader(value = "X-Oversight-Purpose", required = false) String purpose,
                              @RequestHeader(value = "X-Oversight-Reason", required = false) String reason) {
        var review = purpose == null && reason == null ? null : new TicketOversightService.Request(purpose, reason);
        return referrals.list(TicketRequester.from(jwt), id, page, size, review);
    }

    record CaseLink(@NotNull UUID caseId, @NotNull @PositiveOrZero Long expectedVersion) {
        @JsonAnySetter
        void reject(String name, Object value) {
            throw new IllegalArgumentException("Unsupported case link field.");
        }
    }

    record DispositionSync(@NotNull @PositiveOrZero Long expectedVersion) {
        @JsonAnySetter
        void reject(String name, Object value) {
            throw new IllegalArgumentException("Only the referral version is accepted.");
        }
    }

    @PutMapping(ADMIN + "/case-link")
    ReferralService.Summary link(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                 @Valid @RequestBody CaseLink request) {
        return referrals.handoff(TicketRequester.from(jwt), id, request.expectedVersion(), request.caseId());
    }

    @PutMapping(ADMIN + "/disposition")
    ReferralService.Summary sync(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                 @Valid @RequestBody DispositionSync request) {
        return referrals.handoff(TicketRequester.from(jwt), id, request.expectedVersion(), null);
    }
}
