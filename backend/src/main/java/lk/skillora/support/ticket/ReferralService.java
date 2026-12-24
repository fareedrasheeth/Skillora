package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.sql.ResultSet;
import java.sql.SQLException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
class ReferralService {
    private final JdbcTemplate jdbc;
    private final TicketRepository tickets;
    private final TicketQueryService queries;
    private final TicketLifecycleService lifecycle;
    private final TicketAttachmentService attachments;
    private final TicketOversightService oversight;
    private final TicketNotifications notifications;
    private final Optional<ReferralCases> cases;

    ReferralService(JdbcTemplate jdbc, TicketQueryService queries, TicketLifecycleService lifecycle,
                    TicketAttachmentService attachments, TicketOversightService oversight, TicketRepository tickets,
                    TicketNotifications notifications, Optional<ReferralCases> cases) {
        this.jdbc = jdbc;
        this.tickets = tickets;
        this.queries = queries;
        this.lifecycle = lifecycle;
        this.attachments = attachments;
        this.oversight = oversight;
        this.notifications = notifications;
        this.cases = cases;
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Summary(UUID id, UUID ticketId, String state, Instant createdAt, Instant updatedAt, String approvedUpdate,
                   String caseType, String reason, String reference, UUID caseId, Long version, List<UUID> evidenceIds) {}

    record Page(List<Summary> items, int page, int size, long totalItems, boolean canRefer,
                @JsonInclude(JsonInclude.Include.NON_NULL) String appealReference) {}

    private String appealReference(UUID ticketId) {
        return jdbc.queryForList("SELECT suspension_reference FROM support_suspension_appeal WHERE ticket_id = ?",
                String.class, ticketId).stream().findFirst().orElse(null);
    }

    private boolean permitted(TicketRequester actor, SupportTicket ticket) {
        return actor.isOfficer() && actor.accountId().equals(ticket.getAssignedOfficerId())
                && !jdbc.queryForList("""
                SELECT officer_account_id FROM support_referral_access WHERE officer_account_id = ? AND active
                """, UUID.class, actor.accountId()).isEmpty();
    }

    @Transactional
    public Summary submit(TicketRequester actor, UUID ticketId, ReferralCreate request) {
        SupportTicket ticket = queries.readableTicket(actor, ticketId);
        if (!permitted(actor, ticket)) throw TicketIntakeException.forbidden();
        request.validate();
        String verifiedReference = appealReference(ticketId);
        if (verifiedReference != null && (request.caseType() != ReferralCases.Type.SUSPENSION_APPEAL
                || !verifiedReference.equals(request.reference()))) {
            throw TicketIntakeException.invalid("reference", "Use the verified suspension reference for this appeal.");
        }
        for (UUID file : request.evidenceIds()) {
            if (!attachments.isLinked(ticket, file)) {
                throw TicketIntakeException.invalid("evidenceIds", "Select attachments from this ticket.");
            }
        }

        // Win the ticket version before creating links, history or external case associations.
        lifecycle.referralCreated(actor, ticketId, request.expectedVersion(), request.reason());
        UUID id = UUID.randomUUID();
        int inserted = jdbc.update("""
                INSERT INTO ticket_referral
                    (id, ticket_id, ticket_version, officer_account_id, case_type, reason, reference, state, active_ticket_id)
                VALUES (?, ?, ?, ?, ?, ?, ?, 'PENDING', ?) ON CONFLICT DO NOTHING
                """, id, ticketId, ticket.getVersion(), actor.accountId(), request.caseType().name(),
                request.reason(), request.reference(), ticketId);
        if (inserted == 0) throw conflict();
        for (UUID file : request.evidenceIds()) {
            jdbc.update("INSERT INTO ticket_referral_evidence (referral_id, file_id) VALUES (?, ?)", id, file);
        }
        audit(id, actor.accountId(), "SUBMITTED", null);
        if (request.caseIdHint() != null) {
            var context = context(ticket, id, request.caseType(), request.reference());
            link(actor.accountId(), context, request.caseIdHint());
        }
        return staffSummary(id);
    }

    private void validatePage(int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw TicketIntakeException.invalid("page", "Choose a valid page and a size from 1 to 100.");
        }
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public TicketQueryService.TicketPage<TicketAttachmentService.Evidence> evidence(
            TicketRequester actor, UUID id, int page, int size) {
        validatePage(page, size);
        SupportTicket ticket = queries.readableTicket(actor, id);
        if (!permitted(actor, ticket)) throw TicketIntakeException.forbidden();
        return attachments.evidence(ticket, page, size);
    }

    @Transactional(isolation = Isolation.REPEATABLE_READ)
    public Page list(TicketRequester actor, UUID id, int page, int size, TicketOversightService.Request review) {
        validatePage(page, size);
        SupportTicket ticket = review == null ? queries.readableTicket(actor, id) : oversight.referralAccess(actor, id, review);
        boolean officer = review == null && permitted(actor, ticket);
        long total = jdbc.queryForObject("SELECT COUNT(*) FROM ticket_referral WHERE ticket_id = ?", Long.class, id);
        // Page the referrals before joining their files so evidence never splits a page.
        boolean privileged = officer || review != null;
        List<Summary> items = jdbc.query("""
                SELECT r.*, e.file_id FROM (
                    SELECT * FROM ticket_referral WHERE ticket_id = ? ORDER BY ticket_version DESC LIMIT ? OFFSET ?
                ) r LEFT JOIN ticket_referral_evidence e ON e.referral_id = r.id AND ?
                ORDER BY r.ticket_version DESC, e.file_id
                """, rows -> {
            List<Summary> results = new ArrayList<>();
            while (rows.next()) {
                UUID key = rows.getObject("id", UUID.class);
                if (results.isEmpty() || !results.getLast().id().equals(key)) {
                    results.add(map(rows, key, privileged ? new ArrayList<>() : null));
                }
                UUID file = rows.getObject("file_id", UUID.class);
                if (privileged && file != null) results.getLast().evidenceIds().add(file);
            }
            return results;
        }, id, size, page * size, privileged);
        return new Page(items, page, size, total, officer && ticket.getStatus() == TicketStatus.IN_PROGRESS,
                officer ? appealReference(id) : null);
    }

    private Summary staffSummary(UUID id) {
        List<UUID> evidence = jdbc.queryForList("""
                SELECT file_id FROM ticket_referral_evidence WHERE referral_id = ? ORDER BY file_id
                """, UUID.class, id);
        return jdbc.queryForObject("SELECT * FROM ticket_referral WHERE id = ?",
                (row, index) -> map(row, id, evidence), id);
    }

    private Summary map(ResultSet row, UUID id, List<UUID> evidence) throws SQLException {
        boolean privileged = evidence != null;
        return new Summary(id, row.getObject("ticket_id", UUID.class), row.getString("state"),
                row.getTimestamp("created_at").toInstant(), row.getTimestamp("updated_at").toInstant(),
                row.getString("approved_update"), privileged ? row.getString("case_type") : null,
                privileged ? row.getString("reason") : null, privileged ? row.getString("reference") : null,
                privileged ? row.getObject("case_id", UUID.class) : null, privileged ? row.getLong("version") : null,
                evidence);
    }

    @Transactional
    public Summary handoff(TicketRequester actor, UUID id, long expectedVersion, UUID caseId) {
        if (!actor.roles().contains("ADMINISTRATOR")) throw TicketIntakeException.forbidden();
        UUID ticketId = jdbc.queryForList("SELECT ticket_id FROM ticket_referral WHERE id = ?", UUID.class, id)
                .stream().findFirst().orElseThrow(TicketIntakeException::notFound);
        if (jdbc.queryForList("""
                SELECT ticket_id FROM support_oversight_access
                WHERE admin_account_id = ? AND ticket_id = ? AND purpose = 'REFERRAL' AND active
                """, UUID.class, actor.accountId(), ticketId).isEmpty()) {
            throw TicketIntakeException.notFound();
        }
        jdbc.queryForObject("SELECT id FROM support_ticket WHERE id = ? FOR UPDATE", UUID.class, ticketId);
        SupportTicket ticket = tickets.findById(ticketId).orElseThrow(TicketIntakeException::notFound);
        Summary current = staffSummary(id);
        if (ticket.getStatus() != TicketStatus.REFERRED_TO_ADMIN || current.version() != expectedVersion
                || current.state().equals("DISPOSITION_RECORDED")) throw conflict();
        var context = context(ticket, id, ReferralCases.Type.valueOf(current.caseType()), current.reference());
        if (caseId != null) {
            if (current.caseId() != null) throw conflict();
            link(actor.accountId(), context, caseId);
            notifications.referralUpdated(ticket, id);
        } else {
            // Accept only an update cleared for the requester by Administration, never client-supplied text.
            var decision = gateway().recordedDisposition(actor.accountId(), context, current.caseId());
            if (decision == null) throw conflict();
            jdbc.update("""
                    UPDATE ticket_referral SET state = 'DISPOSITION_RECORDED', active_ticket_id = NULL,
                        approved_update = ?, version = version + 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?
                    """, decision.approvedUpdate(), id);
            UUID event = audit(id, actor.accountId(), "DISPOSITION_RECORDED", current.caseId());
            notifications.referralUpdated(ticket, event);
        }
        return staffSummary(id);
    }

    private ReferralCases.Context context(SupportTicket ticket, UUID id, ReferralCases.Type type, String reference) {
        return new ReferralCases.Context(id, ticket.getId(), ticket.getCreatorAccountId(),
                ticket.getCreatorCompanyId(), type, reference);
    }

    private void link(UUID actor, ReferralCases.Context context, UUID caseId) {
        if (!gateway().link(actor, context, caseId)) {
            throw TicketIntakeException.invalid("caseId", "This case cannot be linked to the referral.");
        }
        jdbc.update("""
                UPDATE ticket_referral SET state = 'LINKED', case_id = ?, version = version + 1,
                    updated_at = CURRENT_TIMESTAMP WHERE id = ?
                """, caseId, context.referralId());
        audit(context.referralId(), actor, "LINKED", caseId);
    }

    private UUID audit(UUID id, UUID actor, String action, UUID caseId) {
        UUID event = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO ticket_referral_audit (request_id, referral_id, actor_account_id, action, case_id)
                VALUES (?, ?, ?, ?, ?)
                """, event, id, actor, action, caseId);
        return event;
    }

    private ReferralCases gateway() {
        return cases.orElseThrow(() -> new TicketIntakeException(HttpStatus.SERVICE_UNAVAILABLE,
                "CASE_SERVICE_UNAVAILABLE", "Administrative case validation is unavailable."));
    }

    private TicketIntakeException conflict() {
        return new TicketIntakeException(HttpStatus.CONFLICT, "REFERRAL_CONFLICT",
                "Refresh the referral and check its current state.");
    }
}
