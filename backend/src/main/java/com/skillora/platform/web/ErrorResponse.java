package com.skillora.platform.web;

import com.fasterxml.jackson.annotation.JsonAnyGetter;
import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/** Error contract shared by every endpoint: {@code {code, message, fieldErrors, requestId, ...extra}}. */
@JsonInclude(JsonInclude.Include.ALWAYS)
public record ErrorResponse(String code, String message, Map<String, String> fieldErrors, String requestId,
                            @JsonIgnore Map<String, Object> extra) {

    public ErrorResponse(String code, String message, Map<String, String> fieldErrors, String requestId) {
        this(code, message, fieldErrors, requestId, Map.of());
    }

    @JsonAnyGetter
    public Map<String, Object> anyExtra() {
        return extra == null ? Map.of() : extra;
    }

    public static ErrorResponse of(String code, String message, Map<String, String> fieldErrors) {
        return of(code, message, fieldErrors, Map.of());
    }

    public static ErrorResponse of(String code, String message, Map<String, String> fieldErrors,
                                   Map<String, Object> extra) {
        return new ErrorResponse(code, message, fieldErrors == null ? Map.of() : fieldErrors,
                RequestContext.currentRequestId(), extra == null ? Map.of() : extra);
    }
}
