package lk.skillora.support.ticket;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

import java.util.UUID;

public record TicketQuery(
        @Pattern(regexp = "(?i)mine", message = "Use the mine scope.") String scope,
        TicketStatus status,
        TicketPriority priority,
        UUID categoryId,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String q,
        @Min(0) Integer page,
        @Min(1) @Max(100) Integer size) {

    public TicketQuery {
        page = page == null ? 0 : page;
        size = size == null ? 20 : size;
        q = q == null ? "" : q.strip();
    }
}
