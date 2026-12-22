package lk.skillora.support.ticket;

import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
class SupportUploadAccess implements TicketIntakeAccess.SupportUploads {
    private final NamedParameterJdbcTemplate jdbc;

    SupportUploadAccess(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    @Override
    public boolean canUse(UUID accountId, UUID companyId, UUID messageTicketId, List<UUID> fileIds) {
        var params = new MapSqlParameterSource("files", fileIds)
                .addValue("owner", accountId)
                .addValue("company", companyId)
                .addValue("ticket", messageTicketId);
        return jdbc.queryForObject("""
                SELECT COUNT(*) FROM support_file_asset
                WHERE id IN (:files) AND uploader_account_id = :owner
                  AND company_id IS NOT DISTINCT FROM :company
                  AND message_ticket_id IS NOT DISTINCT FROM :ticket
                """, params, Long.class) == fileIds.size();
    }
}
