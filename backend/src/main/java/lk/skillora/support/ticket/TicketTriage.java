package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.UUID;

public record TicketTriage(
        @NotNull @PositiveOrZero Long expectedVersion,
        TicketPriority priority,
        UUID categoryId,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String reason) {

    public TicketTriage {
        reason = reason == null || reason.isBlank() ? null : reason.strip();
    }

    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported triage field.");
    }
}
