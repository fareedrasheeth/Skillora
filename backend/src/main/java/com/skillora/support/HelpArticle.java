package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import java.time.Instant;

@Entity
@Table(name = "help_article")
public class HelpArticle {
    @Id
    private String id;
    @Column(name = "category_id", nullable = false)
    private String categoryId;
    @Column(name = "category_name", nullable = false)
    private String categoryName;
    @Column(nullable = false)
    private String title;
    @Column(nullable = false)
    private String summary;
    @Column(nullable = false)
    private String content;
    @Column(nullable = false)
    private String status;
    @Column(nullable = false)
    private int revision;
    @Version
    @Column(nullable = false)
    private long version;
    @Column(name = "published_at")
    private Instant publishedAt;

    protected HelpArticle() {}

    public String getId() { return id; }
    public String getCategoryId() { return categoryId; }
    public String getCategoryName() { return categoryName; }
    public String getTitle() { return title; }
    public String getSummary() { return summary; }
    public String getContent() { return content; }
    public String getStatus() { return status; }
    public int getRevision() { return revision; }
    public long getVersion() { return version; }
    public Instant getPublishedAt() { return publishedAt; }
}
