package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/help/articles")
class ArticleController {
    private final ArticleService articles;
    private final ArticleQueryService queries;

    ArticleController(ArticleService articles, ArticleQueryService queries) {
        this.articles = articles;
        this.queries = queries;
    }

    @GetMapping
    HelpPage<ArticleView> list(@RequestParam Map<String, String> params,
                               @RequestParam(required = false) UUID categoryId,
                               @RequestParam(defaultValue = "0") int page,
                               @RequestParam(defaultValue = "20") int size) {
        return queries.list("management".equals(params.get("scope")), params.get("q"), categoryId, page, size);
    }

    @GetMapping("/{id}")
    ArticleView detail(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestParam Map<String, String> params) {
        return queries.detail(id, "management".equals(params.get("scope")), UUID.fromString(jwt.getSubject()));
    }

    @PutMapping("/{id}/feedback")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void giveFeedback(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody ArticleFeedbackWrite request) {
        articles.giveFeedback(UUID.fromString(jwt.getSubject()), id, request);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ArticleView create(@AuthenticationPrincipal Jwt jwt, @RequestBody ArticleWrite request) {
        return articles.create(UUID.fromString(jwt.getSubject()), request);
    }

    @PutMapping("/{id}")
    ArticleView edit(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody ArticleEdit request) {
        return articles.edit(UUID.fromString(jwt.getSubject()), id, request);
    }

    @GetMapping("/{id}/revisions")
    HelpPage<ArticleRevisionView> revisions(@PathVariable UUID id,
                                            @RequestParam(defaultValue = "0") int page,
                                            @RequestParam(defaultValue = "20") int size) {
        return articles.revisions(id, page, size);
    }

    @PostMapping("/{id}/publication")
    ArticleView publishOrArchive(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id,
                                 @RequestBody ArticlePublication request) {
        return articles.publishOrArchive(UUID.fromString(jwt.getSubject()), id, request);
    }
}
