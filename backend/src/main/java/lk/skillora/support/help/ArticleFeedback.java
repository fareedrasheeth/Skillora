package lk.skillora.support.help;

import jakarta.persistence.Embeddable;
import jakarta.persistence.EmbeddedId;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "article_feedback")
public class ArticleFeedback {
    @Embeddable
    public record Id(UUID revisionId, UUID accountId) {
    }

    @EmbeddedId
    private Id id;

    private boolean helpful;

    @UpdateTimestamp
    private Instant updatedAt;

    protected ArticleFeedback() {
    }

    public ArticleFeedback(UUID revisionId, UUID accountId, boolean helpful) {
        this.id = new Id(revisionId, accountId);
        this.helpful = helpful;
    }

    public Id getId() {
        return id;
    }

    public boolean isHelpful() {
        return helpful;
    }

    void setHelpful(boolean helpful) {
        this.helpful = helpful;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
