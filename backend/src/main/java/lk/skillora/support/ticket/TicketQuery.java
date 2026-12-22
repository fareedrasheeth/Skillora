package lk.skillora.support.ticket;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;

import java.util.Locale;
import java.util.UUID;

public record TicketQuery(
        @Pattern(regexp = "mine|queue|assigned|oversight", message = "Use mine, queue, assigned or oversight.") String scope,
        @Pattern(regexp = "assigned|unassigned|me", message = "Use assigned, unassigned or me.") String assignment,
        UUID assigneeId,
        TicketStatus status,
        TicketPriority priority,
        UUID categoryId,
        @Pattern(regexp = "[^\\x00]*", message = "Remove null characters.") String q,
        @Min(0) Integer page,
        @Min(1) @Max(100) Integer size) {

    public TicketQuery {
        scope = scope == null ? "mine" : scope.toLowerCase(Locale.ROOT);
        assignment = assignment == null ? null : assignment.toLowerCase(Locale.ROOT);
        page = page == null ? 0 : page;
        size = size == null ? 20 : size;
        q = q == null ? "" : q.strip();
    }

    void validateFilters() {
        if ((long) page * size > Integer.MAX_VALUE) {
            throw TicketIntakeException.invalid("page", "Page offset is too large.");
        }
        if (!scope.equals("queue") && (assignment != null || assigneeId != null)) {
            throw TicketIntakeException.invalid("assignment", "Assignment filters require the queue scope.");
        }
        if (assignment != null && assigneeId != null) {
            throw TicketIntakeException.invalid("assigneeId", "Use either assignment or assigneeId.");
        }
    }
}
