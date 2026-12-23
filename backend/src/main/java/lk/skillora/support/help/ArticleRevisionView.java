package lk.skillora.support.help;

import java.time.Instant;
import java.util.UUID;

record ArticleRevisionView(int revision, String title, UUID categoryId, String content,
                           UUID authorId, Instant createdAt) {
    static ArticleRevisionView from(KnowledgeArticleRevision revision) {
        return new ArticleRevisionView(revision.getRevision(), revision.getTitle(), revision.getCategory().getId(),
                revision.getContent(), revision.getAuthorAccountId(), revision.getCreatedAt());
    }
}
