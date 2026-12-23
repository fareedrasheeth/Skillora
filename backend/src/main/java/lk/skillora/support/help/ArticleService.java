package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.UUID;

@Service
class ArticleService {
    private final ArticleCategoryRepository categories;
    private final EntityManager entities;
    private final JdbcTemplate jdbc;

    ArticleService(ArticleCategoryRepository categories, EntityManager entities, JdbcTemplate jdbc) {
        this.categories = categories;
        this.entities = entities;
        this.jdbc = jdbc;
    }

    @Transactional
    public ArticleView create(UUID authorId, ArticleWrite request) {
        request.validate();
        ArticleCategory category = activeCategory(request.categoryId());
        KnowledgeArticle article = new KnowledgeArticle(authorId, category);
        entities.persist(article);
        return saveDraft(article, 1, authorId, category, request);
    }

    @Transactional
    public ArticleView edit(UUID editor, UUID id, ArticleEdit request) {
        request.validate();
        KnowledgeArticle article = lockArticle(id, request.expectedVersion());
        ArticleCategory category = activeCategory(request.categoryId());
        int latest = entities.createQuery("""
                select coalesce(max(r.revision), 0) from KnowledgeArticleRevision r where r.article.id = :id
                """, Integer.class).setParameter("id", id).getSingleResult();
        return saveDraft(article, latest + 1, editor, category, request);
    }

    @Transactional(readOnly = true)
    public HelpPage<ArticleRevisionView> revisions(UUID id, int page, int size) {
        int offset = HelpPage.offset(page, size);
        if (entities.find(KnowledgeArticle.class, id) == null) throw notFound();
        long total = entities.createQuery("select count(r) from KnowledgeArticleRevision r where r.article.id = :id",
                Long.class).setParameter("id", id).getSingleResult();
        var items = entities.createQuery("""
                select r from KnowledgeArticleRevision r where r.article.id = :id order by r.revision desc
                """, KnowledgeArticleRevision.class).setParameter("id", id)
                .setFirstResult(offset).setMaxResults(size).getResultList().stream().map(ArticleRevisionView::from).toList();
        return new HelpPage<>(items, page, size, total);
    }

    @Transactional
    public ArticleView publishOrArchive(UUID actorId, UUID id, ArticlePublication request) {
        ArticlePublicationAction action = request.action();
        KnowledgeArticle article = lockArticle(id, request.expectedVersion());
        KnowledgeArticleRevision draft = article.getDraftRevision();
        if (!action.canApplyTo(article.getStatus(), draft != null)) {
            throw new HelpException(HttpStatus.CONFLICT, "INVALID_ARTICLE_STATE",
                    "Publish a saved draft or archive a published article.");
        }

        if (action == ArticlePublicationAction.PUBLISH) {
            activeCategory(draft.getCategory().getId());
            article.publishDraft(Instant.now());
        } else {
            article.archive();
        }
        entities.flush();
        KnowledgeArticleRevision published = article.getPublishedRevision();
        jdbc.update("""
                INSERT INTO article_publication_audit
                    (request_id, actor_account_id, article_id, revision_id, article_version, action)
                VALUES (?, ?, ?, ?, ?, ?)
                """, UUID.randomUUID(), actorId, id, published.getId(), article.getVersion(), action.name());
        return ArticleView.from(article, published);
    }

    @Transactional
    public void giveFeedback(UUID accountId, UUID id, ArticleFeedbackWrite request) {
        boolean helpful = request.helpful();
        // Serialise feedback with publication so a vote cannot move to another revision mid-request.
        KnowledgeArticle article = entities.find(KnowledgeArticle.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (article == null || article.getStatus() != ArticleStatus.PUBLISHED) throw notFound();
        KnowledgeArticleRevision live = article.getPublishedRevision();
        if (request.revision() != null && request.revision() != live.getRevision()) {
            throw new HelpException(HttpStatus.CONFLICT, "STALE_REVISION", "Read the updated article before rating it.");
        }
        var key = new ArticleFeedback.Id(live.getId(), accountId);
        ArticleFeedback response = entities.find(ArticleFeedback.class, key);
        if (response == null) {
            entities.persist(new ArticleFeedback(live.getId(), accountId, helpful));
        } else {
            response.setHelpful(helpful);
        }
    }

    private KnowledgeArticle lockArticle(UUID id, long expectedVersion) {
        KnowledgeArticle article = entities.find(KnowledgeArticle.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (article == null) throw notFound();
        if (article.getVersion() != expectedVersion) {
            throw new HelpException(HttpStatus.CONFLICT, "STALE_ARTICLE", "Refresh the article before saving.");
        }
        return article;
    }

    private HelpException notFound() {
        return new HelpException(HttpStatus.NOT_FOUND, "ARTICLE_NOT_FOUND", "Article not found.");
    }

    private ArticleCategory activeCategory(UUID id) {
        return categories.findByIdAndActiveTrue(id)
                .orElseThrow(() -> HelpException.invalid("categoryId", "Choose an active article category."));
    }

    private ArticleView saveDraft(KnowledgeArticle article, int number, UUID authorId,
                                  ArticleCategory category, ArticleWrite request) {
        KnowledgeArticleRevision draft = new KnowledgeArticleRevision(
                article, number, authorId, category, request.title(), request.content());
        entities.persist(draft);
        // Insert both sides of the circular foreign key before updating the draft pointer.
        entities.flush();
        article.setDraftRevision(draft);

        // Linking the revision advances the article's optimistic lock version.
        entities.flush();
        return ArticleView.from(article, draft);
    }
}
