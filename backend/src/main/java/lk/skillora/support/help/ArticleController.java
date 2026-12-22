package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/help/articles")
class ArticleController {
    private final ArticleService articles;

    ArticleController(ArticleService articles) {
        this.articles = articles;
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ArticleView create(@AuthenticationPrincipal Jwt jwt, @RequestBody ArticleWrite request) {
        return articles.create(UUID.fromString(jwt.getSubject()), request);
    }
}
