package com.skillora.professional;

import com.skillora.platform.web.ApiException;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Pure domain validation and arithmetic for itemised whole-LKR quotations. */
public final class QuoteCalculator {

    public record QuoteLine(String description, long amount) {}

    private QuoteCalculator() {}

    public static long validateAndTotal(List<QuoteLine> items, String warranty, Long clientSuppliedTotal) {
        Map<String, String> errors = new LinkedHashMap<>();
        if (items == null || items.isEmpty()) {
            errors.put("items", "Add at least one quote item.");
        }
        long total = 0;
        if (items != null) {
            for (int i = 0; i < items.size(); i++) {
                QuoteLine item = items.get(i);
                if (item == null || item.description() == null || item.description().trim().isEmpty()) {
                    errors.put("items[" + i + "].description", "Enter an item description.");
                }
                if (item == null || item.amount() < 1) {
                    errors.put("items[" + i + "].amount", "Enter a whole LKR amount greater than zero.");
                } else {
                    try {
                        total = Math.addExact(total, item.amount());
                    } catch (ArithmeticException ex) {
                        errors.put("total", "Quote total exceeds supported limit.");
                    }
                }
            }
        }
        if (warranty == null || warranty.trim().isEmpty()) {
            errors.put("warranty", "Enter a warranty term or state that no warranty is offered.");
        } else if (warranty.trim().length() > 300) {
            errors.put("warranty", "Keep warranty terms to 300 characters or fewer.");
        }
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }
        if (clientSuppliedTotal != null && clientSuppliedTotal != total) {
            throw ApiException.validation("total", "Submitted total does not match the sum of quote items.");
        }
        return total;
    }
}
