package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
class TicketQueueAccess {
    private final JdbcTemplate jdbc;

    TicketQueueAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    List<UUID> permittedCategories(TicketRequester officer) {
        if (!officer.isOfficer()) {
            throw TicketIntakeException.forbidden();
        }
        List<UUID> categories = jdbc.queryForList("""
                SELECT category_id FROM support_queue_access WHERE officer_account_id = ? AND active
                """, UUID.class, officer.accountId());
        if (categories.isEmpty()) {
            throw TicketIntakeException.forbidden();
        }
        return categories;
    }

    void requireManagement(UUID actor, UUID categoryId, UUID target) {
        var grants = lockGrants(actor, target, categoryId, categoryId);
        if (!grants.contains(new Grant(actor, categoryId, true))) {
            throw TicketIntakeException.forbidden();
        }
        if (grants.stream().noneMatch(grant -> grant.officer().equals(target))) {
            throw TicketIntakeException.invalid("officerId", "Choose an active officer in this queue.");
        }
    }

    void requireTriage(UUID actor, SupportTicket ticket, UUID destination) {
        UUID source = ticket.getCategory().getId();
        UUID assignee = ticket.getAssignedOfficerId();
        boolean assignedToActor = actor.equals(assignee);
        if (assignedToActor && source.equals(destination)) {
            return;
        }

        var grants = lockGrants(actor, assignee, source, destination);
        if (!assignedToActor) {
            if (grants.stream().noneMatch(grant -> grant.covers(actor, source))) {
                throw TicketIntakeException.notFound();
            }
            if (!grants.contains(new Grant(actor, source, true))
                    || !grants.contains(new Grant(actor, destination, true))) {
                throw TicketIntakeException.forbidden();
            }
        }
        if (!source.equals(destination) && assignee != null
                && grants.stream().noneMatch(grant -> grant.covers(assignee, destination))) {
            throw TicketIntakeException.invalid("categoryId", "The current officer cannot work in that queue.");
        }
    }

    // Lock both queues in the same order even when two tickets move in opposite directions.
    private List<Grant> lockGrants(UUID actor, UUID target, UUID source, UUID destination) {
        return jdbc.query("""
                SELECT officer_account_id, category_id, can_manage_queue FROM support_queue_access
                WHERE active AND category_id IN (?, ?) AND officer_account_id IN (?, ?)
                ORDER BY officer_account_id, category_id FOR UPDATE
                """, (row, index) -> new Grant(row.getObject("officer_account_id", UUID.class),
                        row.getObject("category_id", UUID.class), row.getBoolean("can_manage_queue")),
                source, destination, actor, target);
    }

    private record Grant(UUID officer, UUID category, boolean canManage) {
        boolean covers(UUID officerId, UUID categoryId) {
            return officer.equals(officerId) && category.equals(categoryId);
        }
    }
}
