package lk.skillora.support.help;

import java.util.UUID;

public record TemplateView(UUID id, String title, String body, UUID categoryId, boolean active, long version) {
    static TemplateView from(ResponseTemplate template) {
        return new TemplateView(template.getId(), template.getTitle(), template.getBody(),
                template.getCategory().getId(), template.isActive(), template.getVersion());
    }
}
