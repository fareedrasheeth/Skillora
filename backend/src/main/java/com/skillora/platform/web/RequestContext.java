package com.skillora.platform.web;

import jakarta.servlet.http.HttpServletRequest;
import org.slf4j.MDC;

/** Access to the current request ID (set by {@link RequestIdFilter}). */
public final class RequestContext {

    public static final String HEADER = "X-Request-Id";
    public static final String MDC_KEY = "requestId";
    public static final String ATTRIBUTE = RequestContext.class.getName() + ".requestId";

    private RequestContext() {}

    /** The request ID of the current thread's request, or {@code null} outside a request. */
    public static String currentRequestId() {
        return MDC.get(MDC_KEY);
    }

    public static String requestId(HttpServletRequest request) {
        Object value = request.getAttribute(ATTRIBUTE);
        return value == null ? currentRequestId() : value.toString();
    }
}
