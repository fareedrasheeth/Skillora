package com.skillora.platform.web;

import java.util.LinkedHashMap;
import java.util.Map;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

/** Validates {@code page}/{@code size} query parameters and builds a stable-ordered {@link Pageable}. */
public final class PageParams {

    public static final int DEFAULT_SIZE = 20;
    public static final int MAX_SIZE = 100;

    private PageParams() {}

    /**
     * @param sort a deterministic sort, which should end with a unique column such as {@code id}
     * @throws ApiException 400 when page &lt; 0 or size is outside 1..100
     */
    public static Pageable of(Integer page, Integer size, Sort sort) {
        int p = page == null ? 0 : page;
        int s = size == null ? DEFAULT_SIZE : size;
        Map<String, String> errors = new LinkedHashMap<>();
        if (p < 0) errors.put("page", "Page must be 0 or greater.");
        if (s < 1 || s > MAX_SIZE) errors.put("size", "Size must be between 1 and " + MAX_SIZE + ".");
        if (!errors.isEmpty()) throw ApiException.validation(errors);
        return PageRequest.of(p, s, sort);
    }
}
