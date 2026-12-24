package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;

import java.util.HashSet;
import java.util.List;
import java.util.UUID;

record ReferralCreate(@NotNull ReferralCases.Type caseType,
                      @NotBlank @Pattern(regexp = "[^\\x00]*") String reason,
                      @Size(max = 200) @Pattern(regexp = "[^\\x00]*") String reference,
                      List<@NotNull UUID> evidenceIds, UUID caseIdHint,
                      @NotNull @PositiveOrZero Long expectedVersion) {
    ReferralCreate {
        reason = reason == null ? null : reason.strip();
        reference = reference == null || reference.isBlank() ? null : reference.strip();
        evidenceIds = evidenceIds == null ? List.of() : evidenceIds;
    }

    void validate() {
        if (new HashSet<>(evidenceIds).size() != evidenceIds.size()) {
            throw TicketIntakeException.invalid("evidenceIds", "Select each attachment only once.");
        }
        if (reference == null && switch (caseType) {
            case WARRANTY, REWORK, VERIFICATION, SUSPENSION_APPEAL -> true;
            default -> false;
        }) {
            throw TicketIntakeException.invalid("reference", "Supply the booking, verification or suspension reference.");
        }
    }

    @JsonAnySetter
    void reject(String name, Object value) {
        throw new IllegalArgumentException("Unsupported referral field.");
    }
}
