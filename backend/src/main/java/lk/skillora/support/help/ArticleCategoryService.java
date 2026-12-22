package lk.skillora.support.help;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.SQLException;
import java.util.List;
import java.util.UUID;

@Service
class ArticleCategoryService {
    private final ArticleCategoryRepository categories;

    ArticleCategoryService(ArticleCategoryRepository categories) {
        this.categories = categories;
    }

    @Transactional(readOnly = true)
    public List<ArticleCategoryView> list(boolean includeInactive) {
        return categories.listCategories(includeInactive).stream().map(ArticleCategoryView::from).toList();
    }

    @Transactional
    public ArticleCategoryView create(ArticleCategoryWrite request) {
        request.validate(true);
        return save(new ArticleCategory(request.name()), request.active());
    }

    @Transactional
    public ArticleCategoryView update(UUID id, ArticleCategoryWrite request) {
        request.validate(false);
        // Read the latest values under lock so a rename cannot undo a concurrent deactivation.
        ArticleCategory category = categories.findForUpdate(id).orElseThrow(() ->
                new HelpException(HttpStatus.NOT_FOUND, "CATEGORY_NOT_FOUND", "Article category not found."));
        if (request.name() != null) {
            category.rename(request.name());
        }
        return save(category, request.active());
    }

    private ArticleCategoryView save(ArticleCategory category, Boolean active) {
        if (active != null) {
            category.setActive(active);
        }
        try {
            // Enforce uniqueness at flush time, including concurrent creates and renames.
            return ArticleCategoryView.from(categories.saveAndFlush(category));
        } catch (DataIntegrityViolationException failure) {
            if (failure.getMostSpecificCause() instanceof SQLException sql && "23505".equals(sql.getSQLState())) {
                throw new HelpException(HttpStatus.CONFLICT, "CATEGORY_EXISTS", "That category name already exists.");
            }
            throw failure;
        }
    }
}
