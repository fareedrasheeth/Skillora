package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonAnySetter;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

import java.util.List;
import java.util.UUID;

public record TicketCreate(
        @NotBlank @Pattern(regexp = TEXT, message = "Remove null characters.") String subject,
        @NotBlank @Pattern(regexp = TEXT, message = "Remove null characters.") String description,
        @NotNull UUID categoryId,
        UUID companyId,
        List<@NotNull UUID> fileIds) {

    // PostgreSQL text columns cannot store a null character.
    private static final String TEXT = "[^\\x00]*";

    public TicketCreate {
        subject = subject == null ? null : subject.strip();
        description = description == null ? null : description.strip();
        fileIds = fileIds == null ? List.of() : fileIds;
    }

    @JsonAnySetter
    void rejectUnknownField(String name, Object value) {
        throw new IllegalArgumentException("Unsupported ticket field.");
    }
}
