package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;

public record TicketTransition(
        @NotNull TicketStatus to,
        @NotNull @PositiveOrZero Long expectedVersion,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String reason,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String resolution) {

    public TicketTransition {
        reason = reason == null || reason.isBlank() ? null : reason.strip();
        resolution = resolution == null || resolution.isBlank() ? null : resolution.strip();
    }

    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported transition field.");
    }
}
