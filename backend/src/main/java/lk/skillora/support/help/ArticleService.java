package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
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
        ArticleCategory category = categories.findByIdAndActiveTrue(request.categoryId())
                .orElseThrow(() -> HelpException.invalid("categoryId", "Choose an active article category."));

        KnowledgeArticle article = new KnowledgeArticle(authorId, category);
        KnowledgeArticleRevision draft = new KnowledgeArticleRevision(
                article, 1, authorId, category, request.title(), request.content());
        entities.persist(article);
        entities.persist(draft);
        article.setDraftRevision(draft);

        // Linking the first revision advances the article's optimistic lock version.
        entities.flush();
        return ArticleView.from(article, draft);
    }
}
