package lk.skillora.support.help;

import java.util.UUID;

public record ArticleCategoryView(UUID id, String name, boolean active) {
    static ArticleCategoryView from(ArticleCategory category) {
        return new ArticleCategoryView(category.getId(), category.getName(), category.isActive());
    }
}
