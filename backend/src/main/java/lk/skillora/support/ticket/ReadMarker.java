package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;

import java.util.UUID;

public record ReadMarker(@NotNull UUID throughMessageId) {
    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported read marker field.");
    }
}
