package com.skillora.platform.web;

import java.util.Map;
import org.springframework.http.HttpStatus;

/**
 * Base class for expected, client-visible failures. Throw one of the typed subclasses from any
 * service or controller; {@link GlobalExceptionHandler} converts it into an {@link ErrorResponse}.
 */
public class ApiException extends RuntimeException {

    private final HttpStatus status;
    private final String code;
    private final Map<String, String> fieldErrors;
    private final Map<String, Object> extra;

    public ApiException(HttpStatus status, String code, String message, Map<String, String> fieldErrors,
                        Map<String, Object> extra) {
        super(message);
        this.status = status;
        this.code = code;
        this.fieldErrors = fieldErrors == null ? Map.of() : fieldErrors;
        this.extra = extra == null ? Map.of() : extra;
    }

    public ApiException(HttpStatus status, String code, String message, Map<String, String> fieldErrors) {
        this(status, code, message, fieldErrors, Map.of());
    }

    public ApiException(HttpStatus status, String code, String message) {
        this(status, code, message, Map.of(), Map.of());
    }

    public HttpStatus getStatus() { return status; }
    public String getCode() { return code; }
    public Map<String, String> getFieldErrors() { return fieldErrors; }
    public Map<String, Object> getExtra() { return extra; }

    // ---- typed factories -------------------------------------------------------------------

    /** 400 with per-field messages. */
    public static ApiException validation(Map<String, String> fieldErrors) {
        return new ApiException(HttpStatus.BAD_REQUEST, "VALIDATION_FAILED", "One or more fields are invalid.", fieldErrors);
    }

    public static ApiException validation(String field, String message) {
        return validation(Map.of(field, message));
    }

    /** 400 with a custom code (e.g. INVALID_FILE_PURPOSE). */
    public static ApiException badRequest(String code, String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, code, message);
    }

    /** 401: missing/invalid credentials. */
    public static ApiException unauthorized(String code, String message) {
        return new ApiException(HttpStatus.UNAUTHORIZED, code, message);
    }

    /** 403: known role/capability denial. Use {@link #notFound()} for records outside the caller's scope. */
    public static ApiException forbidden(String code, String message) {
        return new ApiException(HttpStatus.FORBIDDEN, code, message);
    }

    /** 404: absent OR hidden record (never reveal that a hidden record exists). */
    public static ApiException notFound() {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "The requested resource was not found.");
    }

    /** 409: stale version, duplicate, or invalid state transition. */
    public static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }

    /** 409 with structured conflict payload (e.g. {@code conflicts: [...]}). */
    public static ApiException conflict(String code, String message, Map<String, Object> extra) {
        return new ApiException(HttpStatus.CONFLICT, code, message, Map.of(), extra);
    }

    /** 423: account suspended or locked by governance. */
    public static ApiException locked(String code, String message, Map<String, Object> extra) {
        return new ApiException(HttpStatus.LOCKED, code, message, Map.of(), extra);
    }

    public static ApiException tooManyRequests(String code, String message) {
        return new ApiException(HttpStatus.TOO_MANY_REQUESTS, code, message);
    }

    /** 503, e.g. RECOMMENDATIONS_UNAVAILABLE for an optional feature outage. */
    public static ApiException unavailable(String code, String message) {
        return new ApiException(HttpStatus.SERVICE_UNAVAILABLE, code, message);
    }
}
