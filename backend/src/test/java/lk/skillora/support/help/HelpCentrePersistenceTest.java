package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class HelpCentrePersistenceTest {
    @Autowired
    private EntityManager entities;

    @Autowired
    private JdbcTemplate jdbc;

    private final UUID author = UUID.randomUUID();
    private ArticleCategory category;
    private KnowledgeArticle article;
    private KnowledgeArticleRevision first;

    @BeforeEach
    void saveDraft() {
        category = new ArticleCategory("  Booking  ");
        article = new KnowledgeArticle(author, category);
        first = new KnowledgeArticleRevision(article, 1, author, category, " Book a visit ", " Choose a date. ");
        entities.persist(category);
        entities.persist(article);
        entities.persist(first);
        article.setDraftRevision(first);
        entities.flush();
    }

    @Test
    void reloadsDraftAndItsCategory() {
        entities.clear();
        KnowledgeArticle saved = entities.find(KnowledgeArticle.class, article.getId());
        assertThat(saved.getAuthorAccountId()).isEqualTo(author);
        assertThat(saved.getCategory().getName()).isEqualTo("Booking");
        assertThat(saved.getCategory().isActive()).isTrue();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(saved.getStatus()).isEqualTo(ArticleStatus.DRAFT);
        assertThat(saved.getPublishedRevision()).isNull();
        assertThat(saved.getPublishedAt()).isNull();

        KnowledgeArticleRevision draft = saved.getDraftRevision();
        assertThat(draft.getArticle().getId()).isEqualTo(saved.getId());
        assertThat(draft.getRevision()).isOne();
        assertThat(draft.getAuthorAccountId()).isEqualTo(author);
        assertThat(draft.getTitle()).isEqualTo("Book a visit");
        assertThat(draft.getContent()).isEqualTo("Choose a date.");
        assertThat(draft.getCreatedAt()).isNotNull();
    }

    private void publishFirstRevision() {
        jdbc.update("""
                UPDATE knowledge_article SET status = 'PUBLISHED', published_at = CURRENT_TIMESTAMP,
                    published_revision_id = draft_revision_id, draft_revision_id = NULL WHERE id = ?
                """, article.getId());
        entities.refresh(article);
    }

    @Test
    void newDraftKeepsThePublishedCategoryAndContentIntact() {
        publishFirstRevision();
        long version = article.getVersion();
        ArticleCategory other = new ArticleCategory("Appointments");
        KnowledgeArticleRevision next = new KnowledgeArticleRevision(article, 2, UUID.randomUUID(),
                other, "Edit a visit", "Select a new date.");
        entities.persist(other);
        entities.persist(next);
        article.setDraftRevision(next);
        entities.flush();
        entities.clear();

        KnowledgeArticle saved = entities.find(KnowledgeArticle.class, article.getId());
        assertThat(saved.getVersion()).isEqualTo(version + 1);
        assertThat(saved.getStatus()).isEqualTo(ArticleStatus.PUBLISHED);
        assertThat(saved.getPublishedAt()).isNotNull();
        assertThat(saved.getPublishedRevision().getContent()).isEqualTo("Choose a date.");
        assertThat(saved.getCategory().getId()).isEqualTo(category.getId());
        assertThat(saved.getDraftRevision().getCategory().getId()).isEqualTo(other.getId());
        assertThat(saved.getDraftRevision().getRevision()).isEqualTo(2);
    }

    @Test
    void categoryNamesAreUniqueAfterNormalisation() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO article_category (id, name, normalized_name, created_at, updated_at)
                VALUES (?, 'BOOKING', 'booking', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, UUID.randomUUID())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @ParameterizedTest
    @ValueSource(ints = {0, 1})
    void revisionNumbersMustBePositiveAndUniqueWithinTheArticle(int revision) {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO knowledge_article_revision
                    (id, article_id, revision, author_account_id, category_id, title, content, created_at)
                VALUES (?, ?, ?, ?, ?, 'Title', 'Content', CURRENT_TIMESTAMP)
                """, UUID.randomUUID(), article.getId(), revision, author, category.getId()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @ParameterizedTest
    @ValueSource(booleans = {false, true})
    void neitherRevisionPointerCanReferenceAnotherArticle(boolean published) {
        KnowledgeArticle other = new KnowledgeArticle(author, category);
        entities.persist(other);
        entities.flush();
        String update = published ? """
                UPDATE knowledge_article SET published_revision_id = ?, published_at = CURRENT_TIMESTAMP,
                    status = 'PUBLISHED' WHERE id = ?
                """ : "UPDATE knowledge_article SET draft_revision_id = ? WHERE id = ?";
        assertThatThrownBy(() -> jdbc.update(update, first.getId(), other.getId()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void aPublishedArticleRequiresAPublishedRevision() {
        assertThatThrownBy(() -> jdbc.update("""
                UPDATE knowledge_article SET status = 'PUBLISHED', published_at = CURRENT_TIMESTAMP WHERE id = ?
                """, article.getId())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void thePublishedRevisionCannotAlsoBeTheDraft() {
        publishFirstRevision();
        assertThatThrownBy(() -> jdbc.update("""
                UPDATE knowledge_article SET draft_revision_id = published_revision_id WHERE id = ?
                """, article.getId())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void feedbackIsUniquePerReaderAndRevision() {
        publishFirstRevision();
        UUID reader = UUID.randomUUID();
        ArticleFeedback feedback = new ArticleFeedback(first.getId(), reader, true);
        entities.persist(feedback);
        entities.persist(new ArticleFeedback(first.getId(), UUID.randomUUID(), false));
        KnowledgeArticleRevision second = new KnowledgeArticleRevision(article, 2, author, category,
                "Book a visit", "Select a date and time.");
        entities.persist(second);
        entities.flush();
        jdbc.update("UPDATE knowledge_article SET published_revision_id = ? WHERE id = ?", second.getId(), article.getId());
        entities.persist(new ArticleFeedback(second.getId(), reader, false));
        entities.flush();
        entities.clear();

        ArticleFeedback saved = entities.find(ArticleFeedback.class, new ArticleFeedback.Id(first.getId(), reader));
        assertThat(saved.isHelpful()).isTrue();
        assertThat(saved.getUpdatedAt()).isNotNull();
        assertThat(entities.find(ArticleFeedback.class, new ArticleFeedback.Id(second.getId(), reader)).isHelpful())
                .isFalse();
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO article_feedback (revision_id, account_id, helpful, updated_at)
                VALUES (?, ?, FALSE, CURRENT_TIMESTAMP)
                """, first.getId(), reader)).isInstanceOf(DataIntegrityViolationException.class);
    }
}
