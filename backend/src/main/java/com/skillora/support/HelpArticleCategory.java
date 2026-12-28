package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "help_article_category")
public class HelpArticleCategory {
    @Id
    private String id;
    @Column(nullable = false)
    private String name;

    protected HelpArticleCategory() {}

    public String getId() { return id; }
    public String getName() { return name; }
}
