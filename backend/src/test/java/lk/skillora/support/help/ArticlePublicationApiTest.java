package lk.skillora.support.help;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ArticlePublicationApiTest extends HelpApiTest {
    @Test
    void publishingArchivingAndRepublishingKeepTheRightRevisionAndActor() throws Exception {
        var initial = create("Booking");
        var live = publish(initial);
        assertThat(live.status()).isEqualTo(ArticleStatus.PUBLISHED);
        assertThat(live.publishedAt()).isNotNull();
        assertThat(live.version()).isGreaterThan(initial.version());

        String path = ARTICLES + "/" + live.id();
        var replacement = new ArticleCategory("Appointments");
        entities.persist(replacement);
        entities.flush();
        entities.clear();
        var edited = article(send("editor", put(path), Map.of("title", "Appointment", "content", "New text",
                "categoryId", replacement.getId(), "expectedVersion", live.version())).andExpect(status().isOk()));
        UUID moderator = account("moderator", OFFICER, "MANAGE_CONTENT");
        var archived = article(send("moderator", post(path + "/publication"),
                Map.of("action", "ARCHIVE", "expectedVersion", edited.version())).andExpect(status().isOk()));
        assertThat(archived.status()).isEqualTo(ArticleStatus.ARCHIVED);
        assertThat(archived.title()).isEqualTo(initial.title());
        entities.clear();

        var restored = publish(archived);
        assertThat(restored.revision()).isEqualTo(2);
        assertThat(restored.categoryId()).isEqualTo(replacement.getId());
        assertThat(restored.title()).isEqualTo("Appointment");
        entities.clear();
        var saved = entities.find(KnowledgeArticle.class, restored.id());
        assertThat(saved.getCategory().getId()).isEqualTo(replacement.getId());
        assertThat(saved.getDraftRevision()).isNull();
        assertThat(saved.getPublishedRevision().getRevision()).isEqualTo(2);

        var actions = jdbc.query("""
                SELECT a.action, a.actor_account_id, r.revision FROM article_publication_audit a
                JOIN knowledge_article_revision r ON r.id = a.revision_id
                WHERE a.article_id = ? ORDER BY a.article_version
                """, (row, index) -> row.getString(1) + " " + row.getString(2) + " " + row.getInt(3), live.id());
        assertThat(actions).containsExactly("PUBLISH " + editor + " 1", "ARCHIVE " + moderator + " 1",
                "PUBLISH " + editor + " 2");
    }

    @Test
    void staleVersionsAndInvalidTransitionsCannotGenerateExtraAuditRecords() throws Exception {
        var draft = create("Booking");
        String path = ARTICLES + "/" + draft.id() + "/publication";
        send("editor", post(path), Map.of("action", "ARCHIVE", "expectedVersion", draft.version()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("INVALID_ARTICLE_STATE"));
        var live = publish(draft);
        send("editor", post(path), Map.of("action", "ARCHIVE", "expectedVersion", draft.version()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_ARTICLE"));
        send("editor", post(path), Map.of("action", "PUBLISH", "expectedVersion", live.version()))
                .andExpect(status().isConflict());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM article_publication_audit WHERE article_id = ?",
                Integer.class, draft.id())).isOne();
    }

    @Test
    void onlyValidRequestsFromContentOfficersCanPublishAnActiveCategory() throws Exception {
        var draft = create("Booking");
        String path = ARTICLES + "/" + draft.id() + "/publication";
        var publish = Map.of("action", "PUBLISH", "expectedVersion", draft.version());
        account("reviewer", "ADMINISTRATOR", "REVIEW_HELP");
        send("reviewer", post(path), publish).andExpect(status().isForbidden());
        send("editor", post(path), Map.of("action", "PUBLISH")).andExpect(status().isBadRequest());
        send("editor", post(path), Map.of("action", "DELETE", "expectedVersion", draft.version()))
                .andExpect(status().isBadRequest());
        category.setActive(false);
        entities.flush();
        send("editor", post(path), publish).andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        entities.clear();
        assertThat(entities.find(KnowledgeArticle.class, draft.id()).getStatus()).isEqualTo(ArticleStatus.DRAFT);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM article_publication_audit WHERE article_id = ?",
                Integer.class, draft.id())).isZero();
    }
}
