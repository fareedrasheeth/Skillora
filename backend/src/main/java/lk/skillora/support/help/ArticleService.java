package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
class ArticleService {
    private final ArticleCategoryRepository categories;
    private final EntityManager entities;

    ArticleService(ArticleCategoryRepository categories, EntityManager entities) {
        this.categories = categories;
        this.entities = entities;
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
