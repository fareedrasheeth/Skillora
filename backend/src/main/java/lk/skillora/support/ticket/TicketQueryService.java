package lk.skillora.support.ticket;

import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

@Service
@Transactional(readOnly = true)
class TicketQueryService {
    private static final Sort RECENT_FIRST = Sort.by(Sort.Order.desc("updatedAt"), Sort.Order.asc("id"));

    private final TicketRepository tickets;
    private final TicketIntakeAccess access;
    private final JdbcTemplate jdbc;

    TicketQueryService(TicketRepository tickets, TicketIntakeAccess access, JdbcTemplate jdbc) {
        this.tickets = tickets;
        this.access = access;
        this.jdbc = jdbc;
    }

    record TicketSummary(UUID id, String subject, UUID categoryId, TicketPriority priority,
                         TicketStatus status, Instant createdAt, Instant updatedAt) {
        static TicketSummary from(SupportTicket ticket) {
            return new TicketSummary(ticket.getId(), ticket.getSubject(), ticket.getCategory().getId(),
                    ticket.getPriority(), ticket.getStatus(), ticket.getCreatedAt(), ticket.getUpdatedAt());
        }
    }

    record TicketPage(List<TicketSummary> items, int page, int size, long totalItems) {
    }

    public TicketPage listOwn(TicketRequester actor, TicketQuery query) {
        if (!actor.canSubmit()) {
            throw TicketIntakeException.forbidden();
        }
        if ((long) query.page() * query.size() > Integer.MAX_VALUE) {
            throw TicketIntakeException.invalid("page", "Page offset is too large.");
        }
        PageRequest page = PageRequest.of(query.page(), query.size(), RECENT_FIRST);
        Page<SupportTicket> matches = tickets.findAll(ownedBy(actor).and(matching(query)), page);
        return new TicketPage(matches.map(TicketSummary::from).getContent(),
                matches.getNumber(), matches.getSize(), matches.getTotalElements());
    }

    private Specification<SupportTicket> ownedBy(TicketRequester actor) {
        // Apply membership checks before counting and paging, once per distinct company.
        List<UUID> companies = actor.roles().contains("COMPANY")
                ? tickets.findCompanyIdsByCreator(actor.accountId()).stream()
                        .filter(id -> access.canActFor(actor, id)).toList()
                : List.of();
        return (ticket, query, cb) -> {
            Predicate personal = actor.canSubmitPersonally()
                    ? cb.isNull(ticket.get("creatorCompanyId")) : cb.disjunction();
            Predicate company = companies.isEmpty()
                    ? cb.disjunction() : ticket.get("creatorCompanyId").in(companies);
            return cb.and(cb.equal(ticket.get("creatorAccountId"), actor.accountId()), cb.or(personal, company));
        };
    }

    private Specification<SupportTicket> matching(TicketQuery filters) {
        return (ticket, query, cb) -> {
            List<Predicate> conditions = new ArrayList<>();
            if (filters.status() != null) {
                conditions.add(cb.equal(ticket.get("status"), filters.status()));
            }
            if (filters.priority() != null) {
                conditions.add(cb.equal(ticket.get("priority"), filters.priority()));
            }
            if (filters.categoryId() != null) {
                conditions.add(cb.equal(ticket.get("category").get("id"), filters.categoryId()));
            }
            if (!filters.q().isEmpty()) {
                String text = filters.q().toLowerCase(Locale.ROOT);
                conditions.add(cb.gt(cb.locate(cb.lower(ticket.get("subject")), text), 0));
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
    }

    public TicketDetail detail(TicketRequester actor, UUID id) {
        SupportTicket ticket = tickets.findById(id)
                .filter(record -> canRead(actor, record))
                .orElseThrow(() -> new TicketIntakeException(HttpStatus.NOT_FOUND,
                        "TICKET_NOT_FOUND", "Ticket not found."));

        List<UUID> files = jdbc.queryForList("""
                SELECT file_id FROM support_ticket_attachment WHERE ticket_id = ? ORDER BY file_id
                """, UUID.class, id);
        List<TicketDetail.StatusChange> history = jdbc.query("""
                SELECT new_value, occurred_at FROM support_ticket_event
                WHERE ticket_id = ? AND kind IN ('CREATED', 'STATUS_CHANGED')
                ORDER BY event_sequence
                """, (row, index) -> new TicketDetail.StatusChange(TicketStatus.valueOf(row.getString("new_value")),
                        row.getTimestamp("occurred_at").toInstant()), id);
        return TicketDetail.from(ticket, files, history);
    }

    private boolean canRead(TicketRequester actor, SupportTicket ticket) {
        if (actor.isOfficer() && actor.accountId().equals(ticket.getAssignedOfficerId())) {
            return true;
        }
        return actor.accountId().equals(ticket.getCreatorAccountId())
                && access.canActFor(actor, ticket.getCreatorCompanyId());
    }
}
