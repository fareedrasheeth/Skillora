package lk.skillora.support.help;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.web.server.LocalServerPort;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.client.RestTestClient;
import tools.jackson.databind.JsonNode;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@SpringBootTest(webEnvironment = SpringBootTest.WebEnvironment.RANDOM_PORT, properties = "server.address=127.0.0.1")
@TestPropertySource("/test-database.properties")
class HelpWorkflowTest {
    private final UUID editorId = UUID.randomUUID();
    private final UUID readerId = UUID.randomUUID();
    private final String categoryName = "Visits " + editorId;
    @Autowired private JdbcTemplate jdbc;
    @MockitoBean private JwtDecoder decoder;
    private RestTestClient editor;
    private RestTestClient reader;

    @BeforeEach
    void setUp(@LocalServerPort int port) {
        String base = "http://127.0.0.1:" + port + "/api/v1/help";
        editor = signedIn(base, editorId, "CUSTOMER_SUPPORT_OFFICER");
        reader = signedIn(base, readerId, "PROFESSIONAL");
        jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, 'MANAGE_CONTENT')", editorId);
    }

    private RestTestClient signedIn(String base, UUID id, String role) {
        String token = UUID.randomUUID().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(id.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(120)).build());
        return RestTestClient.bindToServer().baseUrl(base).defaultHeader("Authorization", "Bearer " + token).build();
    }

    @AfterEach
    void removeFixtures() {
        jdbc.update("DELETE FROM article_feedback WHERE account_id = ?", readerId);
        jdbc.update("DELETE FROM article_publication_audit WHERE actor_account_id = ?", editorId);
        // Break the article's references before removing its revisions.
        jdbc.update("""
                UPDATE knowledge_article SET status = 'DRAFT', draft_revision_id = NULL,
                    published_revision_id = NULL, published_at = NULL WHERE author_account_id = ?
                """, editorId);
        jdbc.update("DELETE FROM knowledge_article_revision WHERE author_account_id = ?", editorId);
        jdbc.update("DELETE FROM knowledge_article WHERE author_account_id = ?", editorId);
        jdbc.update("DELETE FROM article_category WHERE name = ?", categoryName);
        jdbc.update("DELETE FROM support_content_access WHERE account_id = ?", editorId);
    }

    private ArticleView changeVisibility(ArticleView article, String action) {
        return editor.post().uri("/articles/{id}/publication", article.id())
                .body(Map.of("action", action, "expectedVersion", article.version()))
                .exchange().expectStatus().isOk().returnResult(ArticleView.class).getResponseBody();
    }

    private ArticleView createDraft() {
        var category = editor.post().uri("/article-categories").body(Map.of("name", categoryName))
                .exchange().expectStatus().isCreated().returnResult(ArticleCategoryView.class).getResponseBody();
        return editor.post().uri("/articles").body(Map.of("title", "Booking times",
                        "categoryId", category.id(), "content", "Select a time."))
                .exchange().expectStatus().isCreated().returnResult(ArticleView.class).getResponseBody();
    }

    @Test
    void simultaneousEditsToTheSameVersionSaveOneNewRevision() throws Exception {
        ArticleView draft = createDraft();
        CyclicBarrier start = new CyclicBarrier(2);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = pool.submit(() -> editAfterBarrier(draft, "Morning visit", start));
            var second = pool.submit(() -> editAfterBarrier(draft, "Evening visit", start));
            int firstStatus = first.get(20, TimeUnit.SECONDS);
            int secondStatus = second.get(20, TimeUnit.SECONDS);
            assertThat(List.of(firstStatus, secondStatus)).containsExactlyInAnyOrder(200, 409);
            editor.get().uri("/articles/{id}/revisions", draft.id()).exchange().expectStatus().isOk()
                    .expectBody().jsonPath("$.totalItems").isEqualTo(2)
                    .jsonPath("$.items[0].title").isEqualTo(firstStatus == 200 ? "Morning visit" : "Evening visit")
                    .jsonPath("$.items[1].title").isEqualTo(draft.title());
        }
    }

    private int editAfterBarrier(ArticleView draft, String title, CyclicBarrier start) throws Exception {
        start.await(10, TimeUnit.SECONDS);
        var response = editor.put().uri("/articles/{id}", draft.id())
                .body(Map.of("title", title, "content", draft.content(), "categoryId", draft.categoryId(),
                        "expectedVersion", draft.version())).exchange().returnResult(JsonNode.class);
        if (response.getStatus().value() == 409) {
            assertThat(response.getResponseBody().get("code").asString()).isEqualTo("STALE_ARTICLE");
        }
        return response.getStatus().value();
    }

    @Test
    void publicationControlsSearchAndVotesAcrossRevisionsAndArchival() {
        var draft = createDraft();
        String search = "/articles?categoryId=" + draft.categoryId() + "&q=booking";
        String path = "/articles/" + draft.id();
        reader.get().uri(search).exchange().expectStatus().isOk().expectBody().jsonPath("$.totalItems").isEqualTo(0);
        reader.get().uri(path).exchange().expectStatus().isNotFound();
        reader.get().uri(path + "?scope=management").exchange().expectStatus().isForbidden();

        ArticleView live = changeVisibility(draft, "PUBLISH");
        reader.get().uri(search).exchange().expectStatus().isOk().expectBody()
                .jsonPath("$.items[0].id").isEqualTo(live.id().toString());
        var vote = Map.of("helpful", true, "revision", live.revision());
        reader.put().uri(path + "/feedback").body(vote).exchange().expectStatus().isNoContent();
        var edit = editor.put().uri(path).body(Map.of("title", "Change an appointment",
                        "categoryId", draft.categoryId(), "content", "Choose another time.", "expectedVersion", live.version()))
                .exchange().expectStatus().isOk().returnResult(ArticleView.class).getResponseBody();

        reader.get().uri(path).exchange().expectStatus().isOk().expectBody()
                .jsonPath("$.title").isEqualTo(live.title()).jsonPath("$.helpful").isEqualTo(true)
                .jsonPath("$.hasDraft").doesNotExist();
        editor.get().uri(path + "?scope=management").exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.title").isEqualTo(edit.title());
        ArticleView updated = changeVisibility(edit, "PUBLISH");
        reader.get().uri(search).exchange().expectStatus().isOk().expectBody().jsonPath("$.totalItems").isEqualTo(0);
        reader.get().uri(path).exchange().expectStatus().isOk().expectBody()
                .jsonPath("$.title").isEqualTo(edit.title()).jsonPath("$.helpful").doesNotExist();
        reader.put().uri(path + "/feedback").body(vote).exchange().expectStatus().isEqualTo(409)
                .expectBody().jsonPath("$.code").isEqualTo("STALE_REVISION");

        changeVisibility(updated, "ARCHIVE");
        reader.get().uri(path).exchange().expectStatus().isNotFound();
        editor.get().uri(path + "/revisions").exchange().expectStatus().isOk()
                .expectBody().jsonPath("$.totalItems").isEqualTo(2);
        assertThat(jdbc.queryForList("""
                SELECT a.action || '/' || CAST(r.revision AS VARCHAR)
                FROM article_publication_audit a JOIN knowledge_article_revision r ON r.id = a.revision_id
                WHERE a.actor_account_id = ? AND a.article_id = ? ORDER BY a.article_version
                """, String.class, editorId, draft.id()))
                .containsExactly("PUBLISH/1", "PUBLISH/2", "ARCHIVE/2");
    }
}
