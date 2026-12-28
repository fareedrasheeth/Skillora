package lk.skillora.support.ticket;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.time.temporal.ChronoUnit;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class SupportReportingService {
    private final NamedParameterJdbcTemplate jdbc;
    private final TicketTimelines timelines;

    SupportReportingService(NamedParameterJdbcTemplate jdbc, TicketTimelines timelines) {
        this.jdbc = jdbc;
        this.timelines = timelines;
    }

    public List<TicketIntakeService.Category> categories(TicketRequester actor) {
        var grants = jdbc.query("""
                SELECT DISTINCT c.id, c.name FROM support_reporting_access r
                JOIN ticket_category c ON c.id = r.category_id
                WHERE r.account_id = :account AND r.active AND (
                    (:admin AND r.role_name = 'ADMINISTRATOR') OR
                    (:officer AND r.role_name = 'CUSTOMER_SUPPORT_OFFICER' AND EXISTS (
                        SELECT 1 FROM support_queue_access q WHERE q.officer_account_id = r.account_id
                        AND q.category_id = r.category_id AND q.active
                    ))
                ) ORDER BY c.name, c.id
                """, Map.of("account", actor.accountId(), "admin", actor.roles().contains("ADMINISTRATOR"),
                "officer", actor.isOfficer()), (row, index) ->
                new TicketIntakeService.Category(row.getObject("id", UUID.class), row.getString("name")));
        if (grants.isEmpty()) throw TicketIntakeException.forbidden();
        return grants;
    }

    public SupportMetrics report(TicketRequester actor, LocalDate from, LocalDate to,
                                 UUID categoryId, TicketPriority priority) {
        Map<UUID, String> scope = new HashMap<>();
        categories(actor).forEach(category -> scope.put(category.id(), category.name()));
        if (categoryId != null && !scope.containsKey(categoryId)) throw TicketIntakeException.forbidden();
        Instant now = Instant.now().truncatedTo(ChronoUnit.MICROS);
        LocalDate today = LocalDate.ofInstant(now, ZoneOffset.UTC);
        if (to != null && to.isAfter(today)) {
            throw TicketIntakeException.invalid("to", "Choose today or an earlier UTC date.");
        }
        if (from != null && from.isAfter(to == null ? today : to)) {
            throw TicketIntakeException.invalid("from", "The start date must be on or before the end date.");
        }
        Instant asOf = to == null || to.equals(today) ? now
                : to.plusDays(1).atStartOfDay(ZoneOffset.UTC).toInstant().minus(1, ChronoUnit.MICROS);
        var params = new MapSqlParameterSource("scope", scope.keySet()).addValue("end", asOf.atOffset(ZoneOffset.UTC));
        if (from != null) params.addValue("start", from.atStartOfDay().atOffset(ZoneOffset.UTC));
        var result = new SupportMetricsCollector();
        while (true) {
            List<Row> batch = batch(params);
            if (batch.isEmpty()) break;
            Map<UUID, Row> cohort = new LinkedHashMap<>();
            batch.forEach(row -> cohort.put(row.id(), row));
            // Both current access and access to the category as of the cutoff are required.
            if (to != null && to.isBefore(today)) restoreAtCutoff(cohort, asOf);
            cohort.values().removeIf(row -> !scope.containsKey(row.category())
                    || (categoryId != null && !categoryId.equals(row.category()))
                    || (priority != null && priority != row.priority()));
            if (!cohort.isEmpty()) collect(cohort, scope, asOf, result);
            params.addValue("cursor", batch.getLast().id());
        }
        return result.finish(from, asOf);
    }

    private record Row(UUID id, Instant created, long version, String subject, UUID category,
                       TicketPriority priority, TicketStatus status) {
        Row before(String kind, String previous) {
            return new Row(id, created, version, subject,
                    kind.equals("CATEGORY_CHANGED") ? UUID.fromString(previous) : category,
                    kind.equals("PRIORITY_CHANGED") ? TicketPriority.valueOf(previous) : priority,
                    kind.equals("STATUS_CHANGED") ? TicketStatus.valueOf(previous) : status);
        }
    }

    private List<Row> batch(MapSqlParameterSource params) {
        String sql = """
                SELECT id, created_at, version, subject, category_id, priority, status FROM support_ticket
                WHERE category_id IN (:scope) AND created_at <= :end
                """;
        if (params.hasValue("start")) sql += " AND created_at >= :start";
        if (params.hasValue("cursor")) sql += " AND id > :cursor";
        return jdbc.query(sql + " ORDER BY id LIMIT 250", params, (row, index) ->
                new Row(row.getObject("id", UUID.class), row.getTimestamp("created_at").toInstant(),
                        row.getLong("version"), row.getString("subject"), row.getObject("category_id", UUID.class),
                        TicketPriority.valueOf(row.getString("priority")), TicketStatus.valueOf(row.getString("status"))));
    }

    private void restoreAtCutoff(Map<UUID, Row> cohort, Instant asOf) {
        // Undo later changes in reverse event order. A later priority or transfer must not rewrite a past report.
        jdbc.query("""
                SELECT ticket_id, kind, old_value FROM support_ticket_event
                WHERE ticket_id IN (:ids) AND occurred_at > :end
                AND kind IN ('STATUS_CHANGED', 'PRIORITY_CHANGED', 'CATEGORY_CHANGED')
                ORDER BY ticket_id, event_sequence DESC
                """, Map.of("ids", cohort.keySet(), "end", asOf.atOffset(ZoneOffset.UTC)), row -> {
            UUID id = row.getObject("ticket_id", UUID.class);
            cohort.put(id, cohort.get(id).before(row.getString("kind"), row.getString("old_value")));
        });
    }

    private void collect(Map<UUID, Row> cohort, Map<UUID, String> scope, Instant asOf, SupportMetricsCollector result) {
        var times = timelines.measure(cohort.values().stream().map(row ->
                new TicketTimelines.Source(row.id(), row.created(), row.priority(), row.version())).toList(), asOf);
        for (var row : cohort.values()) {
            result.ticket(row.created(), row.status(), row.priority(), scope.get(row.category()),
                    row.subject(), times.get(row.id()));
        }

        var params = Map.of("ids", cohort.keySet(), "end", asOf.atOffset(ZoneOffset.UTC));
        jdbc.query("""
                SELECT rating, submitted_at FROM support_feedback WHERE ticket_id IN (:ids) AND submitted_at <= :end
                """, params, row -> {
            result.rating(row.getTimestamp("submitted_at").toInstant(), row.getInt("rating"));
        });
        jdbc.query("""
                SELECT created_at, updated_at, state FROM ticket_referral
                WHERE ticket_id IN (:ids) AND created_at <= :end
                """, params, row -> {
            Instant updated = row.getTimestamp("updated_at").toInstant();
            boolean returned = "DISPOSITION_RECORDED".equals(row.getString("state")) && !updated.isAfter(asOf);
            result.referral(row.getTimestamp("created_at").toInstant(), returned ? updated : null);
        });
        result.recent(jdbc.query("""
                SELECT occurred_at, kind, CASE WHEN kind IN ('CREATED', 'STATUS_CHANGED') THEN new_value END AS status
                FROM support_ticket_event WHERE ticket_id IN (:ids) AND occurred_at <= :end
                ORDER BY occurred_at DESC, ticket_id, event_sequence DESC LIMIT 5
                """, params, (row, index) -> new SupportMetrics.Activity(
                row.getTimestamp("occurred_at").toInstant(), row.getString("kind"),
                row.getString("status") == null ? null : TicketStatus.valueOf(row.getString("status")))));
    }
}
