package lk.skillora.support.ticket;

import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.LongSummaryStatistics;
import java.util.Map;
import java.util.TreeMap;
import java.util.regex.Pattern;

/** A single report's running totals. No subjects, comments, identities or private notes enter the result. */
final class SupportMetricsCollector {
    private static final Map<String, Pattern> TOPICS = Map.of(
            "Sign-in and recovery", Pattern.compile("(?i)\\b(log[ -]?in|sign[ -]?in|password|otp)\\b"),
            "File uploads", Pattern.compile("(?i)\\b(upload\\w*|attachments?)\\b"),
            "Notifications", Pattern.compile("(?i)\\b(notifications?|alerts?)\\b"),
            "App reliability", Pattern.compile("(?i)\\b(crash\\w*|freez\\w*|timeout|timed out|not loading)\\b"));
    private final Map<TicketStatus, Long> statuses = new EnumMap<>(TicketStatus.class);
    private final Map<TicketPriority, Long> priorities = new EnumMap<>(TicketPriority.class);
    private final Map<String, Long> categories = new TreeMap<>();
    private final Map<String, Long> issues = new TreeMap<>();
    private final Map<Integer, Long> ratings = new TreeMap<>();
    private final Map<LocalDate, Day> trends = new TreeMap<>();
    private final List<SupportMetrics.Activity> activity = new ArrayList<>();
    private final LongSummaryStatistics responses = new LongSummaryStatistics();
    private final LongSummaryStatistics waits = new LongSummaryStatistics();
    private final LongSummaryStatistics resolutions = new LongSummaryStatistics();
    private final LongSummaryStatistics turnaround = new LongSummaryStatistics();
    private final LongSummaryStatistics satisfaction = new LongSummaryStatistics();
    private long total;
    private long resolved;
    private long overdue;
    private long upcoming;
    private long referrals;

    SupportMetricsCollector() {
        for (TicketStatus status : TicketStatus.values()) statuses.put(status, 0L);
        for (TicketPriority priority : TicketPriority.values()) priorities.put(priority, 0L);
        for (int rating = 1; rating <= 5; rating++) ratings.put(rating, 0L);
    }

    void ticket(Instant created, TicketStatus status, TicketPriority priority, String category,
                String subject, TicketTiming timing) {
        total++;
        day(created).created++;
        statuses.merge(status, 1L, Long::sum);
        priorities.merge(priority, 1L, Long::sum);
        categories.merge(category, 1L, Long::sum);
        if (timing.overdue()) overdue++;
        if (timing.upcoming()) upcoming++;
        if (timing.firstResponseSeconds() != null) responses.accept(timing.firstResponseSeconds());
        if (timing.queueWaitSeconds() != null) waits.accept(timing.queueWaitSeconds());
        if (timing.firstResolutionSeconds() != null) {
            // Reopening does not remove this ticket from the cohort's resolved numerator.
            resolved++;
            resolutions.accept(timing.firstResolutionSeconds());
        }
        TOPICS.forEach((name, pattern) -> {
            if (pattern.matcher(subject).find()) issues.merge(name, 1L, Long::sum);
        });
    }

    void rating(Instant submitted, int value) {
        ratings.merge(value, 1L, Long::sum);
        satisfaction.accept(value);
        day(submitted).ratings.accept(value);
    }

    void referral(Instant submitted, Instant returned) {
        referrals++;
        day(submitted).referrals++;
        if (returned != null) turnaround.accept(Duration.between(submitted, returned).toSeconds());
    }

    void recent(List<SupportMetrics.Activity> events) {
        activity.addAll(events);
        activity.sort(Comparator.comparing(SupportMetrics.Activity::occurredAt).reversed());
        if (activity.size() > 5) activity.subList(5, activity.size()).clear();
    }

    SupportMetrics finish(LocalDate from, Instant asOf) {
        long backlog = total - statuses.get(TicketStatus.RESOLVED) - statuses.get(TicketStatus.CLOSED);
        var averages = new SupportMetrics.Measures<>(average(responses), average(waits), average(resolutions),
                average(turnaround), average(satisfaction));
        var sizes = new SupportMetrics.Measures<>(responses.getCount(), waits.getCount(), resolutions.getCount(),
                turnaround.getCount(), satisfaction.getCount());
        issues.values().removeIf(count -> count < 2);
        var days = trends.entrySet().stream().map(entry -> {
            Day day = entry.getValue();
            return new SupportMetrics.Trend(entry.getKey(), day.created, day.referrals,
                    day.ratings.getCount(), average(day.ratings));
        }).toList();
        return new SupportMetrics(from, asOf, total, backlog, resolved, total == 0 ? null : 100.0 * resolved / total,
                overdue, upcoming, referrals, statuses, priorities, categories, ratings, issues, averages, sizes,
                days, List.copyOf(activity));
    }

    private static Double average(LongSummaryStatistics samples) {
        return samples.getCount() == 0 ? null : samples.getAverage();
    }

    private Day day(Instant time) {
        return trends.computeIfAbsent(LocalDate.ofInstant(time, ZoneOffset.UTC), ignored -> new Day());
    }

    private static final class Day {
        long created;
        long referrals;
        final LongSummaryStatistics ratings = new LongSummaryStatistics();
    }
}
