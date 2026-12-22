package lk.skillora.support.help;

import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.Immutable;

import java.time.Instant;
import java.util.UUID;

@Entity
@Immutable
@Table(name = "knowledge_article_revision")
public class KnowledgeArticleRevision {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "article_id")
    private KnowledgeArticle article;

    private int revision;
    private UUID authorAccountId;

    // A draft can change category without moving the published article.
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private ArticleCategory category;

    private String title;
    private String content;

    @CreationTimestamp
    private Instant createdAt;

    protected KnowledgeArticleRevision() {
    }

    public KnowledgeArticleRevision(KnowledgeArticle article, int revision, UUID authorAccountId,
                                    ArticleCategory category, String title, String content) {
        this.article = article;
        this.revision = revision;
        this.authorAccountId = authorAccountId;
        this.category = category;
        this.title = title.strip();
        this.content = content.strip();
    }

    public UUID getId() {
        return id;
    }

    public KnowledgeArticle getArticle() {
        return article;
    }

    public int getRevision() {
        return revision;
    }

    public UUID getAuthorAccountId() {
        return authorAccountId;
    }

    public ArticleCategory getCategory() {
        return category;
    }

    public String getTitle() {
        return title;
    }

    public String getContent() {
        return content;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }
}
