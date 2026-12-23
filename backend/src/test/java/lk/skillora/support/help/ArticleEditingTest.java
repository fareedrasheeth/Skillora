package lk.skillora.support.help;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ArticleEditingTest extends HelpApiTest {
    @Test
    void editingAppendsAnAttributedRevisionAndRejectsStaleRequests() throws Exception {
        ArticleView original = create("Book a visit");
        UUID other = account("other", OFFICER, "MANAGE_CONTENT");
        String path = ARTICLES + "/" + original.id();
        var changes = Map.of("title", "Updated", "content", "New instructions",
                "categoryId", category.getId(), "expectedVersion", original.version());
        var edited = article(send("other", put(path), changes).andExpect(status().isOk()));
        assertThat(edited.revision()).isEqualTo(2);
        assertThat(edited.version()).isGreaterThan(original.version());
        entities.flush();
        assertThat(storedVersion(edited)).isEqualTo(edited.version());
        send("editor", put(path), changes).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STALE_ARTICLE"));
        send("other", get(path + "/revisions?size=1"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2)).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].authorId").value(other.toString()))
                .andExpect(jsonPath("$.items[0].content").value("New instructions"));
        account("reviewer", "ADMINISTRATOR", "REVIEW_HELP");
        send("reviewer", get(path + "/revisions?page=1&size=1"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].authorId").value(editor.toString()))
                .andExpect(jsonPath("$.items[0].title").value(original.title()));
        send("customer", get(path + "/revisions"), null).andExpect(status().isForbidden());
        send("reviewer", put(path), changes).andExpect(status().isForbidden());
    }

    @Test
    void editingAPublishedArticleLeavesItsLiveContentAndCategoryAlone() throws Exception {
        ArticleView original = create("Live title");
        entities.flush();
        assertThat(storedVersion(original)).as("version at transaction completion").isEqualTo(original.version());
        entities.clear();
        jdbc.update("""
                UPDATE knowledge_article SET published_revision_id = draft_revision_id, draft_revision_id = NULL,
                    published_at = CURRENT_TIMESTAMP, status = 'PUBLISHED' WHERE id = ?
                """, original.id());
        ArticleCategory newCategory = new ArticleCategory("Payments");
        entities.persist(newCategory);
        entities.flush();
        entities.clear();
        send("editor", put(ARTICLES + "/" + original.id()), Map.of("title", "Future title", "content", "Draft",
                "categoryId", newCategory.getId(), "expectedVersion", original.version())).andExpect(status().isOk());
        entities.clear();
        KnowledgeArticle saved = entities.find(KnowledgeArticle.class, original.id());
        assertThat(saved.getStatus()).isEqualTo(ArticleStatus.PUBLISHED);
        assertThat(saved.getCategory().getId()).isEqualTo(original.categoryId());
        assertThat(saved.getPublishedRevision().getTitle()).isEqualTo(original.title());
        assertThat(saved.getDraftRevision().getCategory().getId()).isEqualTo(newCategory.getId());
        assertThat(saved.getDraftRevision().getTitle()).isEqualTo("Future title");
    }

    private long storedVersion(ArticleView article) {
        return jdbc.queryForObject("SELECT version FROM knowledge_article WHERE id = ?", Long.class, article.id());
    }

    @Test
    void validatesVersionCategoryAndHistoryBounds() throws Exception {
        var draft = create("Title");
        String path = ARTICLES + "/" + draft.id();
        send("editor", put(path), Map.of("title", "New", "content", "Text", "categoryId", category.getId()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.expectedVersion").exists());
        var changes = Map.of("title", "New", "content", "Text", "categoryId", UUID.randomUUID(),
                "expectedVersion", draft.version());
        send("editor", put(path), changes).andExpect(status().isBadRequest());
        send("editor", put(ARTICLES + "/" + UUID.randomUUID()), changes).andExpect(status().isNotFound());
        send("editor", get(path + "/revisions?size=101"), null).andExpect(status().isBadRequest());
        send("editor", get(path + "/revisions"), null).andExpect(jsonPath("$.totalItems").value(1));
    }
}
