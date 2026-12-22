package lk.skillora.support.ticket;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
class TicketNotificationService {
    private static final String FIELDS = """
            SELECT n.id, n.ticket_id, n.kind, n.created_at, n.read_at
            """;
    // The inbox owner must still be entitled to open the linked support conversation.
    private static final String VISIBLE = """
            FROM support_notification n
            JOIN support_ticket t ON t.id = n.ticket_id
            JOIN conversation c ON c.id = t.conversation_id AND c.purpose = 'SUPPORT'
            JOIN conversation_participant p ON p.conversation_id = c.id AND p.account_id = n.recipient_account_id
            WHERE n.recipient_account_id = :account AND n.channel = 'IN_APP'
              AND ((:officer AND t.assigned_officer_id = :account)
                OR (t.creator_account_id = :account AND (
                    (:personal AND t.creator_company_id IS NULL) OR t.creator_company_id IN (:companies))))
            """;

    record Item(UUID id, UUID ticketId, TicketNotifications.Kind kind, Instant createdAt, boolean read) {
    }

    private static final RowMapper<Item> ITEM = (row, index) -> new Item(
            row.getObject("id", UUID.class), row.getObject("ticket_id", UUID.class),
            TicketNotifications.Kind.valueOf(row.getString("kind")), row.getTimestamp("created_at").toInstant(),
            row.getTimestamp("read_at") != null);

    private final NamedParameterJdbcTemplate jdbc;
    private final TicketQueryService tickets;

    TicketNotificationService(NamedParameterJdbcTemplate jdbc, TicketQueryService tickets) {
        this.jdbc = jdbc;
        this.tickets = tickets;
    }

    private MapSqlParameterSource scope(TicketRequester actor) {
        var companies = tickets.authorisedCompanies(actor);
        return new MapSqlParameterSource("account", actor.accountId())
                .addValue("officer", actor.isOfficer())
                .addValue("personal", actor.canSubmitPersonally())
                .addValue("companies", companies.isEmpty() ? null : companies);
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public TicketQueryService.TicketPage<Item> list(TicketRequester actor, int page, int size) {
        if (size < 1 || size > 100) {
            throw TicketIntakeException.invalid("size", "Use a page size between 1 and 100.");
        }
        if (page < 0 || (long) page * size > Integer.MAX_VALUE) {
            throw TicketIntakeException.invalid("page", "Choose a non-negative page within the supported range.");
        }
        var params = scope(actor).addValue("size", size).addValue("offset", page * size);
        long count = jdbc.queryForObject("SELECT COUNT(*) " + VISIBLE, params, Long.class);
        var items = jdbc.query(FIELDS + VISIBLE + "ORDER BY n.created_at DESC, n.id LIMIT :size OFFSET :offset",
                params, ITEM);
        return new TicketQueryService.TicketPage<>(items, page, size, count);
    }

    @Transactional(readOnly = true)
    public Item get(TicketRequester actor, UUID id) {
        return jdbc.query(FIELDS + VISIBLE + "AND n.id = :id", scope(actor).addValue("id", id), ITEM)
                .stream().findFirst().orElseThrow(TicketNotificationService::notFound);
    }

    @Transactional
    public void markRead(TicketRequester actor, UUID id) {
        int matched = jdbc.update("""
                UPDATE support_notification SET read_at = COALESCE(read_at, CURRENT_TIMESTAMP)
                WHERE id = :id AND id IN (SELECT n.id
                """ + VISIBLE + "AND n.id = :id)", scope(actor).addValue("id", id));
        if (matched == 0) {
            throw notFound();
        }
    }

    private static TicketIntakeException notFound() {
        return new TicketIntakeException(HttpStatus.NOT_FOUND, "NOTIFICATION_NOT_FOUND", "Notification not found.");
    }
}
