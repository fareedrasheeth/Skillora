package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.PositiveOrZero;

import java.util.UUID;

public record AssignmentUpdate(
        @NotNull @PositiveOrZero Long expectedVersion,
        UUID officerId,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String reason) {

    public AssignmentUpdate {
        reason = reason == null || reason.isBlank() ? null : reason.strip();
    }

    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported assignment field.");
    }
}
