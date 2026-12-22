package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class ArticleCreationTest {
    private static final String PATH = "/api/v1/help/articles";
    private final UUID editor = UUID.randomUUID();
    private final Map<String, Object> draft = new HashMap<>();
    private ArticleCategory category;

    @Autowired
    private MockMvc mvc;
    @Autowired
    private EntityManager entities;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private JsonMapper json;
    @MockitoBean
    private JwtDecoder decoder;

    @BeforeEach
    void setUp() {
        when(decoder.decode("editor")).thenReturn(Jwt.withTokenValue("editor").header("alg", "RS256")
                .subject(editor.toString()).claim("roles", List.of("CUSTOMER_SUPPORT_OFFICER"))
                .expiresAt(Instant.now().plusSeconds(60)).build());
        jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, 'MANAGE_CONTENT')", editor);
        category = new ArticleCategory("Booking");
        entities.persist(category);
        entities.flush();
        draft.put("categoryId", category.getId());
        draft.put("title", "  Book a visit  ");
        draft.put("content", "  Choose a date.\nConfirm the time.  ");
    }

    private ResultActions create() throws Exception {
        return mvc.perform(post(PATH).header("Authorization", "Bearer editor")
                .contentType("application/json").content(json.writeValueAsString(draft)));
    }

    private void assertNoArticleSaved() {
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM knowledge_article", Integer.class)).isZero();
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM knowledge_article_revision", Integer.class)).isZero();
    }

    @Test
    void createsOneUnpublishedRevisionWithTheAuthenticatedAuthorAndStoredVersion() throws Exception {
        String response = create().andExpect(status().isCreated())
                .andExpect(jsonPath("$.title").value("Book a visit"))
                .andExpect(jsonPath("$.categoryId").value(category.getId().toString()))
                .andExpect(jsonPath("$.content").value("Choose a date.\nConfirm the time."))
                .andExpect(jsonPath("$.status").value("DRAFT"))
                .andExpect(jsonPath("$.revision").value(1))
                .andExpect(jsonPath("$.publishedAt").doesNotHaveJsonPath())
                .andExpect(jsonPath("$.authorAccountId").doesNotHaveJsonPath())
                .andReturn().getResponse().getContentAsString();

        ArticleView result = json.readValue(response, ArticleView.class);
        entities.clear();
        KnowledgeArticle saved = entities.find(KnowledgeArticle.class, result.id());
        assertThat(saved.getVersion()).isEqualTo(result.version());
        assertThat(saved.getAuthorAccountId()).isEqualTo(editor);
        assertThat(saved.getCategory().getId()).isEqualTo(category.getId());
        assertThat(saved.getPublishedRevision()).isNull();
        assertThat(saved.getPublishedAt()).isNull();
        KnowledgeArticleRevision revision = saved.getDraftRevision();
        assertThat(revision.getAuthorAccountId()).isEqualTo(editor);
        assertThat(revision.getArticle().getId()).isEqualTo(saved.getId());
        assertThat(ArticleView.from(saved, revision)).isEqualTo(result);
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM knowledge_article_revision WHERE article_id = ?",
                Integer.class, saved.getId())).isOne();
    }

    @Test
    void requiresAuthenticationAndAnActiveContentGrant() throws Exception {
        mvc.perform(post(PATH).contentType("application/json").content(json.writeValueAsString(draft)))
                .andExpect(status().isUnauthorized());
        jdbc.update("UPDATE support_content_access SET active = FALSE WHERE account_id = ?", editor);
        create().andExpect(status().isForbidden());
        assertNoArticleSaved();
    }

    @ParameterizedTest
    @ValueSource(strings = {"title", "content", "categoryId"})
    void requiresAllDraftFields(String field) throws Exception {
        draft.remove(field);
        create().andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("VALIDATION_ERROR"))
                .andExpect(jsonPath("$.fieldErrors." + field).exists()).andExpect(jsonPath("$.requestId").exists());
        assertNoArticleSaved();
    }

    @ParameterizedTest
    @ValueSource(strings = {"title", "content"})
    void rejectsBlankTextNullCharactersAndNonTextValues(String field) throws Exception {
        for (Object value : List.of(" \n\t", "bad\0text", 123, false)) {
            draft.put(field, value);
            create().andExpect(status().isBadRequest());
        }
        assertNoArticleSaved();
    }

    @Test
    void rejectsMissingInactiveAndMalformedCategoryReferences() throws Exception {
        category.setActive(false);
        entities.flush();
        create().andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        draft.put("categoryId", UUID.randomUUID());
        create().andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        draft.put("categoryId", "1-2-3-4-5");
        create().andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        assertNoArticleSaved();
    }

    @ParameterizedTest
    @ValueSource(strings = {"id", "authorAccountId", "status", "revision", "version", "expectedVersion", "publishedAt"})
    void rejectsClientControlledArticleMetadata(String field) throws Exception {
        draft.put(field, "PUBLISHED");
        create().andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("INVALID_REQUEST"));
        assertNoArticleSaved();
    }
}
