package lk.skillora.support.help;

import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.UUID;

@Component
public class ContentAccess {
    private final JdbcTemplate jdbc;

    ContentAccess(JdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public boolean canManage(UUID accountId, List<String> roles) {
        return roles.contains("CUSTOMER_SUPPORT_OFFICER") && hasGrant(accountId, "MANAGE_CONTENT");
    }

    public boolean canReviewHelp(UUID accountId, List<String> roles) {
        return canManage(accountId, roles)
                || (roles.contains("ADMINISTRATOR") && hasGrant(accountId, "REVIEW_HELP"));
    }

    private boolean hasGrant(UUID accountId, String capability) {
        return !jdbc.queryForList("""
                SELECT 1 FROM support_content_access
                WHERE account_id = ? AND capability = ? AND active
                """, Integer.class, accountId, capability).isEmpty();
    }
}
