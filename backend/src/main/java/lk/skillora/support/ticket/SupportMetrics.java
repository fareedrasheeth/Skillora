package lk.skillora.support.ticket;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;

record SupportMetrics(
        LocalDate from, Instant asOf, long total, long backlog, long resolved, Double resolutionRate,
        long overdue, long upcoming, long referrals,
        Map<TicketStatus, Long> countsByStatus, Map<TicketPriority, Long> countsByPriority,
        Map<String, Long> countsByCategory, Map<Integer, Long> ratings,
        Map<String, Long> recurringIssues, Measures<Double> averages, Measures<Long> sampleSizes,
        List<Trend> trends, List<Activity> recentActivity) {

    record Measures<T>(T firstResponseSeconds, T queueWaitSeconds, T resolutionSeconds,
                       T referralTurnaroundSeconds, T satisfaction) {}

    record Trend(LocalDate day, long created, long referrals, long ratings, Double satisfaction) {}

    record Activity(Instant occurredAt, String kind, TicketStatus status) {}
}
