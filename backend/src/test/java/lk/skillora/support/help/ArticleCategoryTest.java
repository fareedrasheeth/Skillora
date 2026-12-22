package lk.skillora.support.help;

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
import java.util.List;
import java.util.UUID;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class ArticleCategoryTest {
    private static final String PATH = "/api/v1/help/article-categories";
    private static final String AUTH = "Authorization";
    private static final String EDITOR = "Bearer editor";
    private final UUID editor = UUID.randomUUID();

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private JsonMapper json;
    @MockitoBean
    private JwtDecoder decoder;

    @BeforeEach
    void setUp() {
        UUID admin = UUID.randomUUID();
        authenticate("editor", editor, "CUSTOMER_SUPPORT_OFFICER");
        authenticate("admin", admin, "ADMINISTRATOR");
        authenticate("customer", UUID.randomUUID(), "CUSTOMER");
        jdbc.update("""
                INSERT INTO support_content_access (account_id, capability)
                VALUES (?, 'MANAGE_CONTENT'), (?, 'REVIEW_HELP')
                """, editor, admin);
    }

    private void authenticate(String token, UUID account, String role) {
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(account.toString()).claim("roles", List.of(role))
                .expiresAt(Instant.now().plusSeconds(60)).build());
    }

    private ResultActions create(String body) throws Exception {
        return mvc.perform(post(PATH).header(AUTH, EDITOR).contentType("application/json").content(body));
    }

    private String createBooking() throws Exception {
        String response = create("{\"name\":\"  Booking  \"}").andExpect(status().isCreated())
                .andExpect(jsonPath("$.name").value("Booking"))
                .andExpect(jsonPath("$.active").value(true))
                .andExpect(jsonPath("$.normalizedName").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return PATH + "/" + json.readTree(response).get("id").asString();
    }

    private ResultActions update(String path, String body) throws Exception {
        return mvc.perform(patch(path).header(AUTH, EDITOR).contentType("application/json").content(body));
    }

    @Test
    void activeCategoriesAreSortedAndInactiveOnesRequireManagementScope() throws Exception {
        createBooking();
        create("{\"name\":\"accounts\"}").andExpect(status().isCreated());
        create("{\"name\":\"Archived\",\"active\":false}").andExpect(status().isCreated());
        for (String token : List.of(EDITOR, "Bearer customer", "Bearer admin")) {
            mvc.perform(get(PATH).header(AUTH, token)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.length()").value(2))
                    .andExpect(jsonPath("$[0].name").value("accounts"))
                    .andExpect(jsonPath("$[1].name").value("Booking"));
        }
        for (String token : List.of(EDITOR, "Bearer admin")) {
            mvc.perform(get(PATH).header(AUTH, token).param("scope", "management")).andExpect(status().isOk())
                    .andExpect(jsonPath("$.length()").value(3))
                    .andExpect(jsonPath("$[1].active").value(false));
        }
        mvc.perform(get(PATH).header(AUTH, "Bearer customer").param("scope", "management"))
                .andExpect(status().isForbidden());
    }

    @Test
    void patchesPreserveOmittedFieldsAndAllowReactivation() throws Exception {
        String path = createBooking();
        update(path, "{\"active\":false}").andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Booking")).andExpect(jsonPath("$.active").value(false));
        mvc.perform(get(PATH).header(AUTH, "Bearer customer")).andExpect(jsonPath("$").isEmpty());
        update(path, "{\"name\":\"  Appointments \"}").andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Appointments")).andExpect(jsonPath("$.active").value(false));
        update(path, "{\"active\":true}").andExpect(status().isOk());
        mvc.perform(get(PATH).header(AUTH, "Bearer customer"))
                .andExpect(jsonPath("$[0].name").value("Appointments")).andExpect(jsonPath("$[0].active").value(true));
    }

    @Test
    void duplicateNamesConflictEvenWhenInactive() throws Exception {
        update(createBooking(), "{\"active\":false}").andExpect(status().isOk());
        create("{\"name\":\" booking \"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_EXISTS")).andExpect(jsonPath("$.requestId").exists());
    }

    @Test
    void renameChecksTheNormalisedNameButAllowsCaseChangesOnTheSameRow() throws Exception {
        String path = createBooking();
        update(path, "{\"name\":\"BOOKING\"}").andExpect(status().isOk());
        create("{\"name\":\"Payments\"}").andExpect(status().isCreated());
        update(path, "{\"name\":\" payments \"}").andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("CATEGORY_EXISTS"));
    }

    @Test
    void writesRequireAnActiveOfficerGrant() throws Exception {
        mvc.perform(get(PATH)).andExpect(status().isUnauthorized());
        String path = createBooking();
        mvc.perform(patch(path).header(AUTH, "Bearer admin").contentType("application/json")
                .content("{\"active\":false}")).andExpect(status().isForbidden());
        jdbc.update("UPDATE support_content_access SET active = FALSE WHERE account_id = ?", editor);
        create("{\"name\":\"Another\"}").andExpect(status().isForbidden());
        update(path, "{\"active\":false}").andExpect(status().isForbidden());
        mvc.perform(get(PATH).header(AUTH, EDITOR)).andExpect(jsonPath("$[0].active").value(true));
    }

    @Test
    void missingCategoryAndMalformedIdentifierHaveDistinctErrors() throws Exception {
        update(PATH + "/" + UUID.randomUUID(), "{\"active\":false}").andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("CATEGORY_NOT_FOUND"));
        update(PATH + "/invalid", "{\"active\":false}").andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.fieldErrors.id").exists());
    }

    @Test
    void creationRequiresAName() throws Exception {
        create("{\"active\":true}").andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.name").exists());
    }

    @ParameterizedTest
    @ValueSource(strings = {"{}", "{\"name\":\"  \"}", "{\"name\":\"a\\u0000b\"}", "{\"name\":\"x\",\"active\":null}",
            "{\"name\":\"x\",\"id\":\"extra\"}", "{\"name\":123}", "{\"name\":\"x\",\"active\":1}"})
    void invalidFieldsAreRejectedOnCreateAndUpdate(String body) throws Exception {
        create(body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.requestId").exists());
        update(createBooking(), body).andExpect(status().isBadRequest()).andExpect(jsonPath("$.requestId").exists());
    }
}
