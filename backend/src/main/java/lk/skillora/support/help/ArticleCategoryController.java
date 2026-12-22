package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/help/article-categories")
class ArticleCategoryController {
    private final ArticleCategoryService categories;

    ArticleCategoryController(ArticleCategoryService categories) {
        this.categories = categories;
    }

    @GetMapping
    List<ArticleCategoryView> list(@RequestParam Map<String, String> params) {
        // Use the same exact scope parameter checked by the security filter.
        return categories.list("management".equals(params.get("scope")));
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ArticleCategoryView create(@RequestBody ArticleCategoryWrite request) {
        return categories.create(request);
    }

    @PatchMapping("/{id}")
    ArticleCategoryView update(@PathVariable UUID id, @RequestBody ArticleCategoryWrite request) {
        return categories.update(id, request);
    }
}
