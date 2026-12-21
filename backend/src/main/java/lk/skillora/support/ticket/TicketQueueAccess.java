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
                SELECT category_id FROM support_queue_access WHERE officer_account_id = ?
                """, UUID.class, officer.accountId());
        if (categories.isEmpty()) {
            throw TicketIntakeException.forbidden();
        }
        return categories;
    }
}
