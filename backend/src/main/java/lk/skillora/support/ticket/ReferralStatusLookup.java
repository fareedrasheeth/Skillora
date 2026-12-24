package lk.skillora.support.ticket;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.UUID;

@Component
class ReferralStatusLookup implements TicketLifecycleService.ReferralStatus {
    private final JdbcTemplate jdbc;

    ReferralStatusLookup(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean currentReferralReturnedOrDecided(UUID ticketId) {
        return jdbc.query("""
                SELECT state FROM ticket_referral WHERE ticket_id = ?
                ORDER BY ticket_version DESC LIMIT 1
                """, rows -> rows.next() && "DISPOSITION_RECORDED".equals(rows.getString("state")), ticketId);
    }
}
