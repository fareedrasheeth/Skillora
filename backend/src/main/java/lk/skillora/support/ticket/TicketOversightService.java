package lk.skillora.support.ticket;

import org.springframework.dao.DataAccessException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

// Keep oversight separate from the participant checks used for writes and live subscriptions.
@Service
@Transactional(isolation = Isolation.REPEATABLE_READ)
class TicketOversightService {
    private static final String GRANTS = """
            SELECT g.ticket_id FROM support_oversight_access g
            JOIN support_ticket t ON t.id = g.ticket_id
            JOIN conversation c ON c.id = t.conversation_id AND c.purpose = 'SUPPORT'
            WHERE g.admin_account_id = ? AND g.purpose = ? AND g.active
            """;

    private final JdbcTemplate jdbc;
    private final TicketRepository tickets;
    private final TicketQueryService queries;
    private final TicketAttachmentService attachments;
    private final AuditRecorder recorder;

    TicketOversightService(JdbcTemplate jdbc, TicketRepository tickets, TicketQueryService queries,
                           TicketAttachmentService attachments, AuditRecorder recorder) {
        this.jdbc = jdbc;
        this.tickets = tickets;
        this.queries = queries;
        this.attachments = attachments;
        this.recorder = recorder;
    }

    record Request(String purpose, String reason) {
        void validate(TicketRequester actor) {
            if (!actor.roles().contains("ADMINISTRATOR")) {
                throw TicketIntakeException.forbidden();
            }
            if (!"AUDIT".equals(purpose) && !"REFERRAL".equals(purpose)) {
                throw TicketIntakeException.invalid("X-Oversight-Purpose", "Use AUDIT or REFERRAL.");
            }
            if (reason == null || reason.isBlank() || reason.length() > 500
                    || reason.chars().anyMatch(Character::isISOControl)) {
                throw TicketIntakeException.invalid("X-Oversight-Reason", "Supply a reason of up to 500 characters.");
            }
        }
    }

    enum Operation { LIST, DETAIL, CONVERSATION, MESSAGES, DOWNLOAD }

    record Access(UUID requestId, UUID adminId, String purpose, String reason,
                  Operation operation, List<UUID> ticketIds, UUID fileId) {
    }

    interface AuditRecorder {
        void record(Access access);
    }

    public TicketQueryService.TicketPage<TicketQueryService.QueueItem> list(
            TicketRequester actor, TicketQuery filters, Request request) {
        request.validate(actor);
        filters.validateFilters();
        if (!filters.scope().equals("oversight")) {
            throw TicketIntakeException.invalid("scope", "Use the oversight scope for administrative access.");
        }
        List<UUID> grants = jdbc.queryForList(GRANTS, UUID.class, actor.accountId(), request.purpose());
        if (grants.isEmpty()) {
            throw TicketIntakeException.forbidden();
        }
        var page = queries.oversightPage(filters, grants);
        audit(actor, request, Operation.LIST, page.items().stream().map(TicketQueryService.QueueItem::id).toList(), null);
        return page;
    }

    public TicketDetail detail(TicketRequester actor, UUID id, Request request) {
        SupportTicket ticket = requireGrant(actor, id, request);
        TicketDetail detail = queries.detailView(ticket, false);
        audit(actor, request, Operation.DETAIL, List.of(id), null);
        return detail;
    }

    public ConversationView conversation(TicketRequester actor, UUID id, Request request) {
        UUID conversationId = requireGrant(actor, id, request).getConversationId();
        var last = jdbc.query("""
                SELECT sent_at FROM message WHERE conversation_id = ? ORDER BY message_sequence DESC LIMIT 1
                """, rows -> rows.next() ? rows.getTimestamp("sent_at").toInstant() : null, conversationId);
        audit(actor, request, Operation.CONVERSATION, List.of(id), null);
        // An observer has no participant read marker.
        return new ConversationView(conversationId, id, 0, last);
    }

    public TicketQueryService.TicketPage<MessageView> history(
            TicketRequester actor, UUID id, int page, int size, Request request) {
        var history = queries.messagePage(requireGrant(actor, id, request), page, size);
        audit(actor, request, Operation.MESSAGES, List.of(id), null);
        return history;
    }

    public TicketAttachmentService.Download download(TicketRequester actor, UUID id, UUID fileId, Request request) {
        var file = attachments.linkedFile(requireGrant(actor, id, request), fileId);
        audit(actor, request, Operation.DOWNLOAD, List.of(id), fileId);
        return file;
    }

    SupportTicket referralAccess(TicketRequester actor, UUID id, Request request) {
        SupportTicket ticket = requireGrant(actor, id, request);
        audit(actor, request, Operation.DETAIL, List.of(id), null);
        return ticket;
    }

    private SupportTicket requireGrant(TicketRequester actor, UUID id, Request request) {
        request.validate(actor);
        if (jdbc.queryForList(GRANTS + "AND g.ticket_id = ?", UUID.class,
                actor.accountId(), request.purpose(), id).isEmpty()) {
            throw TicketIntakeException.notFound();
        }
        return tickets.findById(id).orElseThrow(TicketIntakeException::notFound);
    }

    private void audit(TicketRequester actor, Request request, Operation operation, List<UUID> ids, UUID fileId) {
        Access access = new Access(UUID.randomUUID(), actor.accountId(), request.purpose(),
                request.reason().strip(), operation, ids, fileId);
        try {
            recorder.record(access);
        } catch (DataAccessException unavailable) {
            throw new TicketIntakeException(HttpStatus.SERVICE_UNAVAILABLE, "OVERSIGHT_AUDIT_UNAVAILABLE",
                    "Oversight access requires an audit record.");
        }
    }
}
