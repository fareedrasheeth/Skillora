package lk.skillora.support.ticket;

import org.springframework.http.HttpStatus;

import java.util.Map;

class TicketIntakeException extends RuntimeException {
    final HttpStatus status;
    final String code;
    final Map<String, String> fields;

    TicketIntakeException(HttpStatus status, String code, String message) {
        this(status, code, message, Map.of());
    }

    private TicketIntakeException(HttpStatus status, String code, String message, Map<String, String> fields) {
        super(message);
        this.status = status;
        this.code = code;
        this.fields = fields;
    }

    static TicketIntakeException invalid(String field, String message) {
        return new TicketIntakeException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, Map.of(field, message));
    }

    static TicketIntakeException forbidden() {
        return new TicketIntakeException(HttpStatus.FORBIDDEN, "FORBIDDEN", "Ticket access denied.");
    }

    static TicketIntakeException notFound() {
        return new TicketIntakeException(HttpStatus.NOT_FOUND, "TICKET_NOT_FOUND", "Ticket not found.");
    }

    static TicketIntakeException staleTicket() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "STALE_TICKET",
                "The ticket has changed. Refresh it before saving.");
    }
}
