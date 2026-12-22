package lk.skillora.support.help;

import org.springframework.http.HttpStatus;

import java.util.Map;

class HelpException extends RuntimeException {
    final HttpStatus status;
    final String code;
    final Map<String, String> fields;

    HelpException(HttpStatus status, String code, String message) {
        this(status, code, message, Map.of());
    }

    private HelpException(HttpStatus status, String code, String message, Map<String, String> fields) {
        super(message);
        this.status = status;
        this.code = code;
        this.fields = fields;
    }

    static HelpException invalid(String field, String message) {
        return new HelpException(HttpStatus.BAD_REQUEST, "VALIDATION_ERROR", message, Map.of(field, message));
    }
}
