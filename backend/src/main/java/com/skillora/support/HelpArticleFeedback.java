package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "help_article_feedback")
@IdClass(HelpArticleFeedback.Key.class)
public class HelpArticleFeedback {
    public static class Key implements Serializable {
        public String articleId;
        public UUID accountId;
        public Key() {}
        public Key(String articleId, UUID accountId) { this.articleId = articleId; this.accountId = accountId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key k)) return false;
            return Objects.equals(articleId, k.articleId) && Objects.equals(accountId, k.accountId);
        }
        @Override public int hashCode() { return Objects.hash(articleId, accountId); }
    }

    @Id @Column(name = "article_id") private String articleId;
    @Id @Column(name = "account_id") private UUID accountId;
    @Column(nullable = false) private boolean helpful;
    @Column(name = "updated_at", nullable = false) private Instant updatedAt;

    protected HelpArticleFeedback() {}

    public HelpArticleFeedback(String articleId, UUID accountId, boolean helpful, Instant updatedAt) {
        this.articleId = articleId;
        this.accountId = accountId;
        this.helpful = helpful;
        this.updatedAt = updatedAt;
    }

    public String getArticleId() { return articleId; }
    public UUID getAccountId() { return accountId; }
    public boolean isHelpful() { return helpful; }
    public void setHelpful(boolean helpful) { this.helpful = helpful; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
}
