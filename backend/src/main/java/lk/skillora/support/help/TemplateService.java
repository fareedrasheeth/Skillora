package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import lk.skillora.support.ticket.TicketCategory;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
@Transactional
class TemplateService {
    private final EntityManager entities;

    TemplateService(EntityManager entities) {
        this.entities = entities;
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public HelpPage<TemplateView> search(String query, UUID categoryId, boolean active, int page, int size) {
        int offset = HelpPage.offset(page, size);
        String pattern = HelpSearch.pattern(query == null ? "" : query);
        String filter = """
                from ResponseTemplate t where t.active = :active
                and (lower(t.title) like :q escape '!' or lower(t.body) like :q escape '!')
                """;
        if (categoryId != null) filter += " and t.category.id = :categoryId";
        var count = entities.createQuery("select count(t) " + filter, Long.class);
        var rows = entities.createQuery("select t " + filter + " order by t.updatedAt desc, t.id", ResponseTemplate.class);
        for (var statement : java.util.List.of(count, rows)) {
            statement.setParameter("active", active).setParameter("q", pattern);
            if (categoryId != null) statement.setParameter("categoryId", categoryId);
        }
        var items = rows.setFirstResult(offset).setMaxResults(size).getResultList()
                .stream().map(TemplateView::from).toList();
        return new HelpPage<>(items, page, size, count.getSingleResult());
    }

    public TemplateView create(UUID manager, TemplateWrite request) {
        request.validate(true);
        var template = new ResponseTemplate(manager, activeCategory(request.categoryId()),
                request.title(), request.body(), request.active());
        entities.persist(template);
        entities.flush();
        return TemplateView.from(template);
    }

    public TemplateView update(UUID manager, UUID id, TemplateWrite request) {
        request.validate(false);
        var template = entities.find(ResponseTemplate.class, id, LockModeType.PESSIMISTIC_WRITE);
        if (template == null) {
            throw new HelpException(HttpStatus.NOT_FOUND, "TEMPLATE_NOT_FOUND", "Template not found.");
        }
        if (template.getVersion() != request.expectedVersion()) {
            throw new HelpException(HttpStatus.CONFLICT, "STALE_TEMPLATE", "Refresh the template before saving.");
        }

        boolean active = request.active() != null ? request.active() : template.isActive();
        TicketCategory category = template.getCategory();
        // An officer can still retire a template after its ticket category has been disabled.
        if (request.categoryId() != null || active) {
            category = activeCategory(request.categoryId() != null ? request.categoryId() : category.getId());
        }
        template.update(manager, category,
                request.title() != null ? request.title() : template.getTitle(),
                request.body() != null ? request.body() : template.getBody(), active);
        entities.flush();
        return TemplateView.from(template);
    }

    private TicketCategory activeCategory(UUID id) {
        TicketCategory category = entities.find(TicketCategory.class, id, LockModeType.PESSIMISTIC_READ);
        if (category == null || !category.isActive()) {
            throw HelpException.invalid("categoryId", "Choose an active ticket category.");
        }
        return category;
    }
}
