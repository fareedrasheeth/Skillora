package lk.skillora.support.help;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
abstract class HelpApiTest {
    static final String ARTICLES = "/api/v1/help/articles";
    static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired EntityManager entities;
    @Autowired JsonMapper json;
    @MockitoBean JwtDecoder decoder;

    ArticleCategory category;
    UUID editor;
    UUID customer;

    @BeforeEach
    void prepareHelp() {
        editor = account("editor", OFFICER, "MANAGE_CONTENT");
        customer = account("customer", "CUSTOMER", null);
        category = new ArticleCategory("Visits");
        entities.persist(category);
        entities.flush();
    }

    UUID account(String token, String role, String permission) {
        UUID id = UUID.randomUUID();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(id.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(120)).build());
        if (permission != null) {
            jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, ?)", id, permission);
        }
        return id;
    }

    ResultActions send(String token, MockHttpServletRequestBuilder request, Object body) throws Exception {
        if (body != null) request.contentType("application/json").content(json.writeValueAsBytes(body));
        return mvc.perform(request.header("Authorization", "Bearer " + token));
    }

    ArticleView create(String title) throws Exception {
        var result = send("editor", post(ARTICLES),
                Map.of("title", title, "categoryId", category.getId(), "content", "Original text"));
        return article(result.andExpect(status().isCreated()));
    }

    ArticleView article(ResultActions response) throws Exception {
        return json.readValue(response.andReturn().getResponse().getContentAsString(), ArticleView.class);
    }

    ArticleView publish(ArticleView draft) throws Exception {
        var result = send("editor", post(ARTICLES + "/" + draft.id() + "/publication"),
                Map.of("action", "PUBLISH", "expectedVersion", draft.version()));
        return article(result.andExpect(status().isOk()));
    }
}
