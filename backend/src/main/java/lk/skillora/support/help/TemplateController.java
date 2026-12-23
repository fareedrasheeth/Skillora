package lk.skillora.support.help;

import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/support/response-templates")
class TemplateController {
    private final TemplateService templates;

    TemplateController(TemplateService templates) {
        this.templates = templates;
    }

    @GetMapping
    HelpPage<TemplateView> search(@RequestParam Map<String, String> params,
                                  @RequestParam(required = false) UUID categoryId,
                                  @RequestParam(defaultValue = "0") int page,
                                  @RequestParam(defaultValue = "20") int size) {
        // The security filter permits active=false only for content managers.
        return templates.search(params.get("q"), categoryId, !"false".equals(params.get("active")), page, size);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    TemplateView create(@AuthenticationPrincipal Jwt jwt, @RequestBody TemplateWrite request) {
        return templates.create(UUID.fromString(jwt.getSubject()), request);
    }

    @PatchMapping("/{id}")
    TemplateView update(@AuthenticationPrincipal Jwt jwt, @PathVariable UUID id, @RequestBody TemplateWrite request) {
        return templates.update(UUID.fromString(jwt.getSubject()), id, request);
    }
}
