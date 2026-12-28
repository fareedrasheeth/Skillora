package lk.skillora.support.ticket;

import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@Component
class TicketTimelines {
    private final NamedParameterJdbcTemplate jdbc;
    private final TicketTargets targets;

    TicketTimelines(NamedParameterJdbcTemplate jdbc, TicketTargets targets) {
        this.jdbc = jdbc;
        this.targets = targets;
    }

    record Source(UUID id, Instant createdAt, TicketPriority priority, long version) {
        static Source of(SupportTicket ticket) {
            return new Source(ticket.getId(), ticket.getCreatedAt(), ticket.getPriority(), ticket.getVersion());
        }
    }

    TicketTiming current(SupportTicket ticket) {
        return measure(List.of(Source.of(ticket)), Instant.now()).get(ticket.getId());
    }

    // Read milestones in batches. A page of tickets needs two queries regardless of its size.
    Map<UUID, TicketTiming> measure(Collection<Source> tickets, Instant asOf) {
        if (tickets.isEmpty()) return Map.of();
        Map<UUID, Source> sources = new HashMap<>();
        for (Source ticket : tickets) sources.put(ticket.id(), ticket);
        var params = Map.of("ids", sources.keySet());
        Map<UUID, List<TicketTiming.Change>> history = new HashMap<>();
        jdbc.query("""
                SELECT ticket_id, ticket_version, new_value, occurred_at FROM support_ticket_event
                WHERE ticket_id IN (:ids) AND kind = 'STATUS_CHANGED'
                ORDER BY ticket_id, event_sequence
                """, params, row -> {
            UUID id = row.getObject("ticket_id", UUID.class);
            if (row.getLong("ticket_version") <= sources.get(id).version()) {
                history.computeIfAbsent(id, key -> new ArrayList<>()).add(new TicketTiming.Change(
                        row.getTimestamp("occurred_at").toInstant(), TicketStatus.valueOf(row.getString("new_value"))));
            }
        });
        Map<UUID, Instant> replies = new HashMap<>();
        // Support messages have exactly two sender roles. Former assignees still count after transfers.
        jdbc.query("""
                SELECT t.id, MIN(m.sent_at) AS first_reply FROM support_ticket t
                JOIN message m ON m.conversation_id = t.conversation_id
                WHERE t.id IN (:ids) AND m.sender_account_id <> t.creator_account_id
                GROUP BY t.id
                """, params, row -> {
            replies.put(row.getObject("id", UUID.class), row.getTimestamp("first_reply").toInstant());
        });

        Map<UUID, TicketTiming> result = new HashMap<>();
        for (Source source : tickets) {
            UUID id = source.id();
            result.put(id, TicketTiming.calculate(source.createdAt(), asOf, replies.get(id),
                    history.getOrDefault(id, List.of()), targets.targets().get(source.priority()), targets.upcomingPercent()));
        }
        return result;
    }
}
