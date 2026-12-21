package lk.skillora.support.ticket;

import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;

import java.util.List;
import java.util.UUID;

record TicketRequester(UUID accountId, List<String> roles) {

    static TicketRequester from(Jwt jwt) {
        if (jwt == null || jwt.getSubject() == null || jwt.getExpiresAt() == null) {
            throw invalidIdentity();
        }
        try {
            UUID accountId = UUID.fromString(jwt.getSubject());
            List<String> roles = jwt.getClaimAsStringList("roles");
            return new TicketRequester(accountId, roles == null ? List.of() : roles);
        } catch (IllegalArgumentException ex) {
            throw invalidIdentity();
        }
    }

    private static TicketIntakeException invalidIdentity() {
        return new TicketIntakeException(HttpStatus.UNAUTHORIZED, "INVALID_TOKEN", "Invalid account identity.");
    }

    boolean canSubmit() {
        return canSubmitPersonally() || roles.contains("COMPANY");
    }

    boolean canSubmitPersonally() {
        return roles.contains("CUSTOMER") || roles.contains("PROFESSIONAL");
    }

    boolean isOfficer() {
        return roles.contains("CUSTOMER_SUPPORT_OFFICER");
    }
}
