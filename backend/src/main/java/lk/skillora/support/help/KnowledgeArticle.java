package lk.skillora.support.help;

import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "knowledge_article")
public class KnowledgeArticle {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    private UUID authorAccountId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private ArticleCategory category;

    @Enumerated(EnumType.STRING)
    private ArticleStatus status = ArticleStatus.INITIAL;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "draft_revision_id")
    private KnowledgeArticleRevision draftRevision;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "published_revision_id")
    private KnowledgeArticleRevision publishedRevision;

    private Instant publishedAt;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected KnowledgeArticle() {
    }

    public KnowledgeArticle(UUID authorAccountId, ArticleCategory category) {
        this.authorAccountId = authorAccountId;
        this.category = category;
    }

    void setDraftRevision(KnowledgeArticleRevision draftRevision) {
        this.draftRevision = draftRevision;
        if (publishedRevision == null) {
            category = draftRevision.getCategory();
        }
    }

    public UUID getId() {
        return id;
    }

    void publishDraft(Instant now) {
        publishedRevision = draftRevision;
        category = draftRevision.getCategory();
        draftRevision = null;
        publishedAt = now;
        status = ArticleStatus.PUBLISHED;
    }

    void archive() {
        status = ArticleStatus.ARCHIVED;
    }

    public UUID getAuthorAccountId() {
        return authorAccountId;
    }

    public ArticleCategory getCategory() {
        return category;
    }

    public ArticleStatus getStatus() {
        return status;
    }

    public KnowledgeArticleRevision getDraftRevision() {
        return draftRevision;
    }

    public KnowledgeArticleRevision getPublishedRevision() {
        return publishedRevision;
    }

    public Instant getPublishedAt() {
        return publishedAt;
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
