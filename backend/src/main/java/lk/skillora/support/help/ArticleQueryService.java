package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.RowMapper;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
class ArticleQueryService {
    private static final String FIELDS = """
            SELECT a.id, r.title, r.category_id, r.content, a.status, r.revision, a.version,
                   a.published_at, a.draft_revision_id IS NOT NULL AS has_draft
            """;
    private static final String PUBLISHED = """
            FROM knowledge_article a JOIN knowledge_article_revision r ON r.id = a.published_revision_id
            WHERE a.status = 'PUBLISHED'
            """;
    private static final String MANAGEMENT = """
            FROM knowledge_article a JOIN knowledge_article_revision r
                ON r.id = COALESCE(a.draft_revision_id, a.published_revision_id)
            WHERE 1 = 1
            """;

    private final NamedParameterJdbcTemplate jdbc;

    ArticleQueryService(NamedParameterJdbcTemplate jdbc) {
        this.jdbc = jdbc;
    }

    public ArticleView detail(UUID id, boolean management, UUID readerId) {
        String sql = FIELDS + """
                , (SELECT f.helpful FROM article_feedback f
                   WHERE f.revision_id = r.id AND f.account_id = :readerId) AS helpful
                """ + (management ? MANAGEMENT : PUBLISHED) + " AND a.id = :id";
        var params = new MapSqlParameterSource("id", id).addValue("readerId", readerId);
        return jdbc.query(sql, params, mapper(management))
                .stream().findFirst().orElseThrow(() ->
                        new HelpException(HttpStatus.NOT_FOUND, "ARTICLE_NOT_FOUND", "Article not found."));
    }

    public HelpPage<ArticleView> list(boolean management, String q, UUID categoryId, int page, int size) {
        int offset = HelpPage.offset(page, size);
        // Apply all filters to the selected revision before counting and paging.
        String matches = management ? MANAGEMENT : PUBLISHED;
        var parameters = new MapSqlParameterSource();
        if (categoryId != null) {
            matches += " AND r.category_id = :categoryId";
            parameters.addValue("categoryId", categoryId);
        }
        if (q != null && !q.isBlank()) {
            matches += " AND (LOWER(r.title) LIKE :q ESCAPE '!' OR LOWER(r.content) LIKE :q ESCAPE '!')";
            parameters.addValue("q", HelpSearch.pattern(q));
        }
        long total = jdbc.queryForObject("SELECT COUNT(*) " + matches, parameters, Long.class);
        String order = management ? "a.updated_at" : "a.published_at";
        String sql = FIELDS + ", CAST(NULL AS BOOLEAN) AS helpful " + matches
                + " ORDER BY " + order + " DESC, a.id LIMIT :size OFFSET :offset";
        parameters.addValue("size", size).addValue("offset", offset);
        return new HelpPage<>(jdbc.query(sql, parameters, mapper(management)), page, size, total);
    }

    private RowMapper<ArticleView> mapper(boolean management) {
        return (row, index) -> {
            var published = row.getTimestamp("published_at");
            return new ArticleView(row.getObject("id", UUID.class), row.getString("title"),
                    row.getObject("category_id", UUID.class), row.getString("content"),
                    ArticleStatus.valueOf(row.getString("status")), row.getInt("revision"), row.getLong("version"),
                    published == null ? null : published.toInstant(), management ? row.getBoolean("has_draft") : null,
                    row.getObject("helpful", Boolean.class));
        };
    }
}
