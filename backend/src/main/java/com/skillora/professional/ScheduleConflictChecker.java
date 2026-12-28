package com.skillora.professional;

import com.skillora.platform.web.ApiException;
import java.util.Arrays;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/** Pure domain rules for availability windows, time parsing, and schedule overlap checks. */
public final class ScheduleConflictChecker {

    private static final Pattern TIME = Pattern.compile("^([01]\\d|2[0-3]):([0-5]\\d)$");
    public static final List<String> WEEKDAYS = List.of("mon", "tue", "wed", "thu", "fri", "sat", "sun");

    public record Slot(String day, String date, int startMinutes, int endMinutes) {}

    public record ActiveEvent(String id, String kind, String status, String day, String date,
                              int startMinutes, int endMinutes) {
        public boolean isActive() {
            if ("BLOCKED".equalsIgnoreCase(kind)) return true;
            if (!"BOOKING".equalsIgnoreCase(kind)) return false;
            return status == null
                    || (!"DECLINED".equalsIgnoreCase(status)
                    && !"CANCELLED".equalsIgnoreCase(status)
                    && !"COMPLETED".equalsIgnoreCase(status));
        }

        public boolean isBlockingForConfirmation() {
            if ("BLOCKED".equalsIgnoreCase(kind)) return true;
            return "BOOKING".equalsIgnoreCase(kind) && "CONFIRMED".equalsIgnoreCase(status);
        }
    }

    private ScheduleConflictChecker() {}

    public static int parseMinutes(String hhmm) {
        if (hhmm == null) return -1;
        Matcher m = TIME.matcher(hhmm.trim());
        if (!m.matches()) return -1;
        return Integer.parseInt(m.group(1)) * 60 + Integer.parseInt(m.group(2));
    }

    public static Set<String> normalizeDays(List<String> rawDays) {
        Set<String> valid = new LinkedHashSet<>();
        if (rawDays == null) return valid;
        for (String d : rawDays) {
            if (d == null) continue;
            String normalized = d.trim().toLowerCase(Locale.ROOT);
            if (WEEKDAYS.contains(normalized)) {
                valid.add(normalized);
            }
        }
        return valid;
    }

    public static Set<String> parseDaysCsv(String csv) {
        if (csv == null || csv.isBlank()) return Set.of();
        return normalizeDays(Arrays.asList(csv.split(",")));
    }

    public static String toDaysCsv(Set<String> days) {
        return WEEKDAYS.stream().filter(days::contains).reduce((a, b) -> a + "," + b).orElse("");
    }

    public static void validateAvailability(Set<String> days, String start, String end) {
        int s = parseMinutes(start);
        int e = parseMinutes(end);
        if (days == null || days.isEmpty()) {
            throw ApiException.validation("days", "Select at least one working day.");
        }
        if (s < 0) {
            throw ApiException.validation("start", "Enter a time in 24-hour format, such as 09:00.");
        }
        if (e < 0) {
            throw ApiException.validation("end", "Enter a time in 24-hour format, such as 17:00.");
        }
        if (e <= s) {
            throw ApiException.validation("end", "End time must be later than start time.");
        }
    }

    public static boolean isWithinAvailability(String day, int startMinutes, int endMinutes,
                                               Set<String> allowedDays, int availStart, int availEnd) {
        String d = day == null ? "" : day.trim().toLowerCase(Locale.ROOT);
        return allowedDays.contains(d)
                && startMinutes >= 0
                && endMinutes > startMinutes
                && startMinutes >= availStart
                && endMinutes <= availEnd;
    }

    public static boolean overlaps(int aStart, int aEnd, int bStart, int bEnd) {
        return aStart < bEnd && bStart < aEnd;
    }

    public static boolean hasOverlap(Slot proposed, List<ActiveEvent> events, String excludingId) {
        return checkOverlap(proposed, events, excludingId, false);
    }

    /** When confirming a booking, only BLOCKED slots and already-CONFIRMED bookings block confirmation. */
    public static boolean hasBlockingOverlap(Slot proposed, List<ActiveEvent> events, String excludingId) {
        return checkOverlap(proposed, events, excludingId, true);
    }

    private static boolean checkOverlap(Slot proposed, List<ActiveEvent> events, String excludingId,
                                        boolean confirmedOnly) {
        if (proposed.endMinutes() <= proposed.startMinutes()) return true;
        String propDay = proposed.day() == null ? "" : proposed.day().trim().toLowerCase(Locale.ROOT);
        for (ActiveEvent ev : events) {
            if (ev.id() != null && ev.id().equals(excludingId)) continue;
            if (confirmedOnly ? !ev.isBlockingForConfirmation() : !ev.isActive()) continue;
            String evDay = ev.day() == null ? "" : ev.day().trim().toLowerCase(Locale.ROOT);
            boolean sameSlotDay = !proposed.date().isBlank() && !ev.date().isBlank()
                    ? proposed.date().equals(ev.date()) && propDay.equals(evDay)
                    : propDay.equals(evDay);
            if (sameSlotDay && overlaps(proposed.startMinutes(), proposed.endMinutes(),
                    ev.startMinutes(), ev.endMinutes())) {
                return true;
            }
        }
        return false;
    }

    public static List<ActiveEvent> findAvailabilityConflicts(Set<String> days, int availStart, int availEnd,
                                                              List<ActiveEvent> events) {
        return events.stream()
                .filter(ev -> "BOOKING".equalsIgnoreCase(ev.kind()) && ev.isActive())
                .filter(ev -> !isWithinAvailability(ev.day(), ev.startMinutes(), ev.endMinutes(),
                        days, availStart, availEnd))
                .toList();
    }
}
