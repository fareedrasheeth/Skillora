package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.JsonUnwrapped;
import jakarta.persistence.criteria.Predicate;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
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
    private final ConversationMessageRepository messages;
    private final TicketIntakeAccess access;
    private final TicketQueueAccess queueAccess;
    private final JdbcTemplate jdbc;
    private final TicketFeedbackService feedback;
    private final TicketTimelines timelines;

    TicketQueryService(TicketRepository tickets, ConversationMessageRepository messages, TicketIntakeAccess access,
                       TicketQueueAccess queueAccess, JdbcTemplate jdbc, TicketFeedbackService feedback,
                       TicketTimelines timelines) {
        this.tickets = tickets;
        this.messages = messages;
        this.access = access;
        this.queueAccess = queueAccess;
        this.jdbc = jdbc;
        this.feedback = feedback;
        this.timelines = timelines;
    }

    record TicketSummary(UUID id, String subject, UUID categoryId, TicketPriority priority,
                         TicketStatus status, Instant createdAt, Instant updatedAt) {
        static TicketSummary from(SupportTicket ticket) {
            return new TicketSummary(ticket.getId(), ticket.getSubject(), ticket.getCategory().getId(),
                    ticket.getPriority(), ticket.getStatus(), ticket.getCreatedAt(), ticket.getUpdatedAt());
        }
    }

    // Only fields visible before a claim. The version lets an officer detect a lost claim.
    record QueueItem(UUID id, UUID categoryId, String categoryName, TicketPriority priority,
                     TicketStatus status, @JsonProperty("assigneeId") UUID assignedOfficerId,
                     long version, Instant createdAt, Instant updatedAt) implements TicketUpdateResult {
        static QueueItem from(SupportTicket ticket) {
            TicketCategory category = ticket.getCategory();
            return new QueueItem(ticket.getId(), category.getId(), category.getName(), ticket.getPriority(),
                    ticket.getStatus(), ticket.getAssignedOfficerId(), ticket.getVersion(),
                    ticket.getCreatedAt(), ticket.getUpdatedAt());
        }
    }

    record TimedQueueItem(@JsonUnwrapped QueueItem ticket, Instant firstResponseDueAt, Instant resolutionDueAt,
                          boolean upcoming, boolean overdue, boolean resolutionPaused) {
        static TimedQueueItem from(QueueItem ticket, TicketTiming timing) {
            return new TimedQueueItem(ticket, timing.firstResponseDueAt(), timing.resolutionDueAt(),
                    timing.upcoming(), timing.overdue(), timing.resolutionPaused());
        }
    }

    record TicketPage<T>(List<T> items, int page, int size, long totalItems) {
        static <T> TicketPage<T> from(Page<T> matches) {
            return new TicketPage<>(matches.getContent(), matches.getNumber(),
                    matches.getSize(), matches.getTotalElements());
        }
    }

    public TicketPage<?> list(TicketRequester actor, TicketQuery filters) {
        filters.validateFilters();
        if (filters.scope().equals("oversight")) {
            throw TicketIntakeException.forbidden();
        }
        PageRequest page = PageRequest.of(filters.page(), filters.size(), RECENT_FIRST);
        if (filters.scope().equals("mine")) {
            if (!actor.canSubmit()) {
                throw TicketIntakeException.forbidden();
            }
            Page<SupportTicket> matches = tickets.findAll(ownedBy(actor).and(matching(filters)), page);
            return TicketPage.from(matches.map(TicketSummary::from));
        }

        Specification<SupportTicket> visible = officerScope(actor, filters);
        Page<QueueItem> matches = tickets.findBy(visible.and(matching(filters)),
                query -> query.as(QueueItem.class).page(page));
        var timing = timelines.measure(matches.getContent().stream().map(item ->
                new TicketTimelines.Source(item.id(), item.createdAt(), item.priority(), item.version())).toList(),
                Instant.now());
        return TicketPage.from(matches.map(item -> TimedQueueItem.from(item, timing.get(item.id()))));
    }

    TicketPage<QueueItem> oversightPage(TicketQuery filters, List<UUID> ticketIds) {
        Specification<SupportTicket> granted = (ticket, query, cb) -> ticket.get("id").in(ticketIds);
        PageRequest page = PageRequest.of(filters.page(), filters.size(), RECENT_FIRST);
        return TicketPage.from(tickets.findBy(granted.and(matching(filters)),
                query -> query.as(QueueItem.class).page(page)));
    }

    private Specification<SupportTicket> officerScope(TicketRequester actor, TicketQuery filters) {
        if (filters.scope().equals("assigned")) {
            if (!actor.isOfficer()) {
                throw TicketIntakeException.forbidden();
            }
            return (ticket, query, cb) -> cb.equal(ticket.get("assignedOfficerId"), actor.accountId());
        }

        List<UUID> categories = queueAccess.permittedCategories(actor);
        return (ticket, query, cb) -> {
            Predicate eligible = ticket.get("category").get("id").in(categories);
            var assignee = ticket.<UUID>get("assignedOfficerId");
            if (filters.assigneeId() != null) {
                return cb.and(eligible, cb.equal(assignee, filters.assigneeId()));
            }
            if (filters.assignment() == null) {
                return eligible;
            }
            return cb.and(eligible, switch (filters.assignment()) {
                case "unassigned" -> cb.isNull(assignee);
                case "assigned" -> cb.isNotNull(assignee);
                case "me" -> cb.equal(assignee, actor.accountId());
                default -> throw TicketIntakeException.invalid("assignment", "Unknown assignment filter.");
            });
        };
    }

    List<UUID> authorisedCompanies(TicketRequester actor) {
        // Apply membership checks before counting and paging, once per distinct company.
        return actor.roles().contains("COMPANY")
                ? tickets.findCompanyIdsByCreator(actor.accountId()).stream()
                        .filter(id -> access.canActFor(actor, id)).toList()
                : List.of();
    }

    private Specification<SupportTicket> ownedBy(TicketRequester actor) {
        List<UUID> companies = authorisedCompanies(actor);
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
                if (filters.scope().equals("mine")) {
                    conditions.add(cb.gt(cb.locate(cb.lower(ticket.get("subject")), text), 0));
                } else {
                    // Searching private text would reveal it through the result count.
                    conditions.add(cb.or(
                            cb.gt(cb.locate(cb.lower(ticket.get("category").get("name")), text), 0),
                            cb.gt(cb.locate(cb.lower(ticket.get("id").cast(String.class)), text), 0)));
                }
            }
            return cb.and(conditions.toArray(Predicate[]::new));
        };
    }

    TicketUpdateResult afterUpdate(TicketRequester actor, SupportTicket ticket) {
        return actor.accountId().equals(ticket.getAssignedOfficerId())
                ? detail(actor, ticket.getId())
                : QueueItem.from(ticket);
    }

    SupportTicket readableTicket(TicketRequester actor, UUID id) {
        return tickets.findById(id)
                .filter(record -> canRead(actor, record))
                .orElseThrow(TicketIntakeException::notFound);
    }

    SupportTicket conversationTicket(TicketRequester actor, UUID id) {
        // A participant can lose their role or company access while still in the conversation.
        return tickets.findForParticipant(id, actor.accountId())
                .filter(ticket -> canRead(actor, ticket))
                .orElseThrow(TicketIntakeException::notFound);
    }

    public ConversationView conversation(TicketRequester actor, UUID id) {
        SupportTicket ticket = conversationTicket(actor, id);
        UUID conversationId = ticket.getConversationId();
        // Read both values from one snapshot. A participant's own messages never count as unread.
        return jdbc.query("""
                SELECT (SELECT COUNT(*) FROM message m
                        WHERE m.conversation_id = p.conversation_id
                          AND m.message_sequence > p.last_read_sequence
                          AND m.sender_account_id <> p.account_id) AS unread_count,
                       (SELECT m.sent_at FROM message m
                        WHERE m.conversation_id = p.conversation_id
                        ORDER BY m.message_sequence DESC LIMIT 1) AS last_message_at
                FROM conversation_participant p
                WHERE p.conversation_id = ? AND p.account_id = ?
                """, (row, index) -> {
                    var lastMessage = row.getTimestamp("last_message_at");
                    return new ConversationView(conversationId, id, row.getLong("unread_count"),
                            lastMessage == null ? null : lastMessage.toInstant());
                }, conversationId, actor.accountId()).stream().findFirst().orElseThrow(TicketIntakeException::notFound);
    }

    // Keep access, page contents and totals on the same snapshot during sends or reassignment.
    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public TicketPage<MessageView> messageHistory(TicketRequester actor, UUID id, int page, int size) {
        return messagePage(conversationTicket(actor, id), page, size);
    }

    TicketPage<MessageView> messagePage(SupportTicket ticket, int page, int size) {
        if (size < 1 || size > 100) {
            throw TicketIntakeException.invalid("size", "Use a page size between 1 and 100.");
        }
        if (page < 0 || (long) page * size > Integer.MAX_VALUE) {
            throw TicketIntakeException.invalid("page", "Choose a non-negative page within the supported range.");
        }
        UUID conversationId = ticket.getConversationId();
        Page<ConversationMessage> history = messages.findByConversationIdOrderByMessageSequenceAsc(
                conversationId, PageRequest.of(page, size));
        return TicketPage.from(history.map(MessageView::from));
    }

    public TicketDetail detail(TicketRequester actor, UUID id) {
        SupportTicket ticket = readableTicket(actor, id);
        boolean assignee = isAssignee(actor, ticket);
        return detailView(ticket, assignee, assignee ? null : feedback.find(id, actor.accountId()));
    }

    TicketDetail detailView(SupportTicket ticket, boolean includeOfficerActivity) {
        return detailView(ticket, includeOfficerActivity, null);
    }

    private TicketDetail detailView(SupportTicket ticket, boolean includeOfficerActivity,
                                    TicketFeedbackService.Receipt receipt) {
        UUID id = ticket.getId();
        List<UUID> files = jdbc.queryForList("""
                SELECT file_id FROM support_ticket_attachment WHERE ticket_id = ? ORDER BY file_id
                """, UUID.class, id);
        // Another transaction may commit between loading the ticket and reading its events.
        List<TicketDetail.StatusChange> history = jdbc.query("""
                SELECT new_value, occurred_at, resolution_summary FROM support_ticket_event
                WHERE ticket_id = ? AND ticket_version <= ? AND kind IN ('CREATED', 'STATUS_CHANGED')
                ORDER BY event_sequence
                """, (row, index) -> new TicketDetail.StatusChange(TicketStatus.valueOf(row.getString("new_value")),
                        row.getTimestamp("occurred_at").toInstant(), row.getString("resolution_summary")),
                id, ticket.getVersion());
        return TicketDetail.from(ticket, files, history, includeOfficerActivity ? officerActivity(ticket) : null,
                receipt, timelines.current(ticket));
    }

    private List<TicketDetail.Activity> officerActivity(SupportTicket ticket) {
        // Referral reasons require separate referral access. Keep audit request IDs internal.
        return jdbc.query("""
                SELECT event_sequence, ticket_version, kind, actor_account_id, old_value, new_value,
                       CASE WHEN kind = 'STATUS_CHANGED' AND new_value = 'REFERRED_TO_ADMIN'
                            THEN NULL ELSE reason END AS visible_reason,
                       resolution_summary, occurred_at
                FROM support_ticket_event
                WHERE ticket_id = ? AND ticket_version <= ?
                ORDER BY event_sequence
                """, (row, index) -> new TicketDetail.Activity(
                        row.getLong("event_sequence"), row.getLong("ticket_version"),
                        SupportTicketEvent.Kind.valueOf(row.getString("kind")), row.getObject("actor_account_id", UUID.class),
                        row.getString("old_value"), row.getString("new_value"), row.getString("visible_reason"),
                        row.getString("resolution_summary"), row.getTimestamp("occurred_at").toInstant()),
                ticket.getId(), ticket.getVersion());
    }

    private boolean canRead(TicketRequester actor, SupportTicket ticket) {
        if (isAssignee(actor, ticket)) {
            return true;
        }
        return actor.accountId().equals(ticket.getCreatorAccountId())
                && access.canActFor(actor, ticket.getCreatorCompanyId());
    }

    private boolean isAssignee(TicketRequester actor, SupportTicket ticket) {
        return actor.isOfficer() && actor.accountId().equals(ticket.getAssignedOfficerId());
    }
}
