package lk.skillora.support.help;

import jakarta.servlet.Filter;
import jakarta.servlet.ServletContext;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Qualifier;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class ContentAccessTest {
    private static final String ARTICLES = "/api/v1/help/articles";
    private static final String ARTICLE = ARTICLES + "/" + UUID.randomUUID();
    private static final String CATEGORIES = "/api/v1/help/article-categories";
    private static final String TEMPLATES = "/api/v1/support/response-templates";
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final UUID account = UUID.randomUUID();

    @Autowired
    @Qualifier("springSecurityFilterChain")
    private Filter security;
    @Autowired
    private ServletContext context;
    @Autowired
    private JdbcTemplate jdbc;
    @MockitoBean
    private JwtDecoder decoder;

    private void signIn(String role) {
        when(decoder.decode("test")).thenReturn(Jwt.withTokenValue("test").header("alg", "RS256")
                .subject(account.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private void grant(String capability) {
        jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, ?)", account, capability);
    }

    // Exercise the actual bearer filter and route matchers independently of the content controllers.
    private MockHttpServletResponse request(MockHttpServletRequestBuilder builder) throws Exception {
        var response = new MockHttpServletResponse();
        security.doFilter(builder.buildRequest(context), response, (req, res) -> response.setStatus(204));
        return response;
    }

    private int status(MockHttpServletRequestBuilder builder) throws Exception {
        return request(builder.header("Authorization", "Bearer test")).getStatus();
    }

    @Test
    void requiresAnExpiringBearerIdentity() throws Exception {
        assertThat(request(get(ARTICLES)).getStatus()).isEqualTo(401);
        assertThat(request(post(CATEGORIES)).getStatus()).isEqualTo(401);
        assertThat(request(get(TEMPLATES)).getStatus()).isEqualTo(401);
        when(decoder.decode("test")).thenReturn(Jwt.withTokenValue("test").header("alg", "RS256")
                .subject(account.toString()).claim("roles", List.of(OFFICER)).build());
        assertThat(status(get(ARTICLES))).isEqualTo(401);
    }

    @Test
    void aCapabilityNameInTheTokenCannotReplaceAGrantOrPortalRole() throws Exception {
        signIn("MANAGE_CONTENT");
        assertThat(status(get(ARTICLES))).isEqualTo(403);
        assertThat(status(post(ARTICLES))).isEqualTo(403);
        when(decoder.decode("test")).thenReturn(Jwt.withTokenValue("test").header("alg", "RS256")
                .subject(account.toString()).claim("roles", List.of(OFFICER, "MANAGE_CONTENT"))
                .expiresAt(Instant.now().plusSeconds(60)).build());
        assertThat(status(post(ARTICLES))).isEqualTo(403);
        assertThat(status(get(TEMPLATES))).isEqualTo(204);
    }

    @ParameterizedTest
    @ValueSource(strings = {"CUSTOMER", "PROFESSIONAL", "COMPANY"})
    void portalUsersCanReadPublishedHelpAndSubmitHelpfulness(String role) throws Exception {
        signIn(role);
        grant("MANAGE_CONTENT");
        assertThat(status(get(CATEGORIES))).isEqualTo(204);
        assertThat(status(get(ARTICLES))).isEqualTo(204);
        assertThat(status(get(ARTICLE).param("scope", "published"))).isEqualTo(204);
        assertThat(status(put(ARTICLE + "/feedback"))).isEqualTo(204);
        assertThat(status(get(ARTICLE).param("scope", "management"))).isEqualTo(403);
        assertThat(status(get(TEMPLATES))).isEqualTo(403);
        assertThat(status(post(ARTICLES))).isEqualTo(403);
    }

    @Test
    void queueManagersCanUseActiveTemplatesButCannotManageContent() throws Exception {
        signIn(OFFICER);
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                SELECT ?, id, TRUE FROM ticket_category WHERE name = 'Other'
                """, account);
        assertThat(status(get(TEMPLATES))).isEqualTo(204);
        assertThat(status(get(TEMPLATES).param("active", "true"))).isEqualTo(204);
        assertThat(status(get(TEMPLATES).param("active", "false"))).isEqualTo(403);
        assertThat(status(put(ARTICLE + "/feedback"))).isEqualTo(403);
        assertThat(status(get(ARTICLES).param("scope", "management"))).isEqualTo(403);
        var denied = request(post(ARTICLE + "/publication").header("Authorization", "Bearer test"));
        assertThat(denied.getStatus()).isEqualTo(403);
        assertThat(denied.getContentAsString()).contains("FORBIDDEN", "requestId");
    }

    @Test
    void contentManagementRequiresAnActiveGrantForThisOfficerOnEveryRequest() throws Exception {
        signIn(OFFICER);
        jdbc.update("INSERT INTO support_content_access (account_id, capability) VALUES (?, 'MANAGE_CONTENT')",
                UUID.randomUUID());
        assertThat(status(post(ARTICLES))).isEqualTo(403);
        grant("MANAGE_CONTENT");
        assertThat(status(post(CATEGORIES))).isEqualTo(204);
        assertThat(status(patch(CATEGORIES + "/" + UUID.randomUUID()))).isEqualTo(204);
        assertThat(status(get(ARTICLES).param("scope", "management"))).isEqualTo(204);
        assertThat(status(post(ARTICLES))).isEqualTo(204);
        assertThat(status(put(ARTICLE))).isEqualTo(204);
        assertThat(status(post(ARTICLE + "/publication"))).isEqualTo(204);
        assertThat(status(get(TEMPLATES).param("active", "false"))).isEqualTo(204);
        assertThat(status(post(TEMPLATES))).isEqualTo(204);
        assertThat(status(patch(TEMPLATES + "/" + UUID.randomUUID()))).isEqualTo(204);
        jdbc.update("UPDATE support_content_access SET active = FALSE WHERE account_id = ?", account);
        assertThat(status(put(ARTICLE))).isEqualTo(403);
        assertThat(status(post(CATEGORIES))).isEqualTo(403);
        assertThat(status(post(TEMPLATES))).isEqualTo(403);
        assertThat(status(get(TEMPLATES))).isEqualTo(204);
    }

    @Test
    void authorisedAdministratorsHaveReadOnlyHelpOversight() throws Exception {
        signIn("ADMINISTRATOR");
        grant("MANAGE_CONTENT");
        assertThat(status(get(ARTICLE).param("scope", "management"))).isEqualTo(403);
        grant("REVIEW_HELP");
        assertThat(status(get(ARTICLE).param("scope", "management"))).isEqualTo(204);
        assertThat(status(post(ARTICLE + "/publication"))).isEqualTo(403);
        assertThat(status(post(CATEGORIES))).isEqualTo(403);
        assertThat(status(get(TEMPLATES))).isEqualTo(403);
        jdbc.update("UPDATE support_content_access SET active = FALSE WHERE account_id = ?", account);
        assertThat(status(get(ARTICLES).param("scope", "management"))).isEqualTo(403);
    }

    @Test
    void ambiguousFiltersAndUnsupportedOperationsAreDenied() throws Exception {
        signIn(OFFICER);
        assertThat(status(get(ARTICLE).param("scope", "published", "management"))).isEqualTo(403);
        assertThat(status(get(ARTICLES).param("scope", "unknown"))).isEqualTo(403);
        assertThat(status(get(TEMPLATES).param("active", "true", "false"))).isEqualTo(403);
        grant("MANAGE_CONTENT");
        assertThat(status(delete(ARTICLE))).isEqualTo(403);
        assertThat(status(delete(TEMPLATES))).isEqualTo(403);
    }
}
