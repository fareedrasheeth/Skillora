package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;
import java.util.UUID;

public record SupportMessageCreate(
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String body,
        List<@NotNull UUID> fileIds,
        Boolean requestAdditionalInfo) {

    public SupportMessageCreate {
        body = body == null || body.isBlank() ? null : body.strip();
        fileIds = fileIds == null ? List.of() : fileIds;
        requestAdditionalInfo = Boolean.TRUE.equals(requestAdditionalInfo);
    }

    void validateContent() {
        if (body == null && requestAdditionalInfo) {
            throw TicketIntakeException.invalid("body", "Enter the information request.");
        }
        if (body == null && fileIds.isEmpty()) {
            throw TicketIntakeException.invalid("body", "Enter a message or attach a file.");
        }
    }

    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported message field.");
    }
}
