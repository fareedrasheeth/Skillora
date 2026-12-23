package lk.skillora.support.help;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.UUID;

public record ArticleView(UUID id, String title, UUID categoryId, String content,
                          ArticleStatus status, int revision, long version,
                          @JsonInclude(JsonInclude.Include.NON_NULL) Instant publishedAt,
                          @JsonInclude(JsonInclude.Include.NON_NULL) Boolean hasDraft,
                          @JsonInclude(JsonInclude.Include.NON_NULL) Boolean helpful) {

    static ArticleView from(KnowledgeArticle article, KnowledgeArticleRevision revision) {
        return new ArticleView(article.getId(), revision.getTitle(), revision.getCategory().getId(),
                revision.getContent(), article.getStatus(), revision.getRevision(),
                article.getVersion(), article.getPublishedAt(), article.getDraftRevision() != null, null);
    }
}
