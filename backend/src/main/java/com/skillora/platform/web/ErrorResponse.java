package com.skillora.platform.web;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.util.Map;

/** Error contract shared by every endpoint: {@code {code, message, fieldErrors, requestId}}. */
@JsonInclude(JsonInclude.Include.ALWAYS)
public record ErrorResponse(String code, String message, Map<String, String> fieldErrors, String requestId) {

    public static ErrorResponse of(String code, String message, Map<String, String> fieldErrors) {
        return new ErrorResponse(code, message, fieldErrors == null ? Map.of() : fieldErrors, RequestContext.currentRequestId());
    }
}
