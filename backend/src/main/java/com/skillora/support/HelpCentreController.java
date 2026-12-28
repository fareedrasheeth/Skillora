package com.skillora.support;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.identity.security.CurrentAccounts;
import com.skillora.platform.web.PageParams;
import com.skillora.platform.web.PageResponse;
import java.util.Map;
import org.springframework.data.domain.Sort;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/help")
public class HelpCentreController {

    public record ArticleFeedbackRequest(Boolean helpful) {}

    private final SupportService support;

    public HelpCentreController(SupportService support) {
        this.support = support;
    }

    @GetMapping("/article-categories")
    public Map<String, Object> categories() {
        return Map.of("items", support.listHelpCategories());
    }

    @GetMapping("/articles")
    public PageResponse<SupportService.HelpArticleView> listArticles(
            @RequestParam(required = false) Integer page,
            @RequestParam(required = false) Integer size,
            @RequestParam(required = false) String q) {
        return support.listHelpArticles(q, PageParams.of(page, size, Sort.unsorted()),
                CurrentAccounts.current().orElse(null));
    }

    @GetMapping("/articles/{id}")
    public SupportService.HelpArticleView getArticle(@PathVariable String id) {
        return support.getHelpArticle(id, CurrentAccounts.current().orElse(null));
    }

    @PutMapping("/articles/{id}/feedback")
    public Map<String, Object> feedback(CurrentAccount current, @PathVariable String id,
                                        @RequestBody ArticleFeedbackRequest req) {
        return support.submitHelpArticleFeedback(current, id, req.helpful());
    }
}
