package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import lk.skillora.support.ticket.TicketCategory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class ResponseTemplatePersistenceTest {
    @Autowired
    private EntityManager entities;
    @Autowired
    private JdbcTemplate jdbc;

    private final UUID manager = UUID.randomUUID();
    private TicketCategory category;

    @BeforeEach
    void setUp() {
        category = new TicketCategory("Template test");
        entities.persist(category);
        entities.flush();
    }

    @Test
    void reloadsTemplateAndItsTicketCategory() {
        var template = new ResponseTemplate(manager, category, "  Ask for date  ", " Which date? ", true);
        entities.persist(template);
        entities.flush();
        entities.clear();

        var saved = entities.find(ResponseTemplate.class, template.getId());
        assertThat(saved.getTitle()).isEqualTo("Ask for date");
        assertThat(saved.getBody()).isEqualTo("Which date?");
        assertThat(saved.getCategory().getId()).isEqualTo(category.getId());
        assertThat(saved.getManagedByAccountId()).isEqualTo(manager);
        assertThat(saved.isActive()).isTrue();
        assertThat(saved.getVersion()).isZero();
        assertThat(saved.getCreatedAt()).isNotNull();
        assertThat(saved.getUpdatedAt()).isNotNull();
    }

    private UUID insert(UUID categoryId, String title, String body, long version) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO response_template
                    (id, category_id, managed_by_account_id, title, body, version, created_at, updated_at)
                VALUES (?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, id, categoryId, manager, title, body, version);
        return id;
    }

    @Test
    void requiresExplicitActivation() {
        UUID id = insert(category.getId(), "Title", "Body", 0);
        assertThat(entities.find(ResponseTemplate.class, id).isActive()).isFalse();
    }

    @ParameterizedTest
    @CsvSource({"'  ',Body,0", "Title,'  ',0", "Title,Body,-1"})
    void rejectsEmptyFieldsAndNegativeVersions(String title, String body, long version) {
        assertThatThrownBy(() -> insert(category.getId(), title, body, version))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void articleCategoriesCannotBeUsedForTicketReplies() {
        var articleCategory = new ArticleCategory("General help");
        entities.persist(articleCategory);
        entities.flush();
        assertThatThrownBy(() -> insert(articleCategory.getId(), "Title", "Body", 0))
                .isInstanceOf(DataIntegrityViolationException.class);
    }
}
