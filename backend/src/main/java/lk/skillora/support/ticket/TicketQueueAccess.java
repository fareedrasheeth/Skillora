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
        // Lock in a consistent order so neither grant can be revoked during the transfer.
        var grants = jdbc.query("""
                SELECT officer_account_id, can_manage_queue FROM support_queue_access
                WHERE category_id = ? AND active AND officer_account_id IN (?, ?)
                ORDER BY officer_account_id FOR UPDATE
                """, (row, index) -> new Grant(row.getObject("officer_account_id", UUID.class),
                        row.getBoolean("can_manage_queue")), categoryId, actor, target);
        if (grants.stream().noneMatch(grant -> grant.officer().equals(actor) && grant.canManage())) {
            throw TicketIntakeException.forbidden();
        }
        if (grants.stream().noneMatch(grant -> grant.officer().equals(target))) {
            throw TicketIntakeException.invalid("officerId", "Choose an active officer in this queue.");
        }
    }

    private record Grant(UUID officer, boolean canManage) {
    }
}
