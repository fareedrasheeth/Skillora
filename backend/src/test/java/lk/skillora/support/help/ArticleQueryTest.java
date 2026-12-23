package lk.skillora.support.help;

import org.junit.jupiter.api.Test;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ArticleQueryTest extends HelpApiTest {
    @Test
    void publicSearchUsesOnlyTheLiveRevisionEvenWhileItsReplacementIsEdited() throws Exception {
        var live = publish(create("Book a visit"));
        ArticleCategory future = new ArticleCategory("New category");
        entities.persist(future);
        entities.flush();
        String path = ARTICLES + "/" + live.id();
        send("editor", put(path), Map.of("title", "Pending", "content", "Private changes",
                "categoryId", future.getId(), "expectedVersion", live.version())).andExpect(status().isOk());

        send("customer", get(path), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value(live.title()))
                .andExpect(jsonPath("$.revision").value(1))
                .andExpect(jsonPath("$.hasDraft").doesNotHaveJsonPath());
        send("customer", get(ARTICLES).param("q", "private"), null).andExpect(jsonPath("$.totalItems").value(0));
        send("customer", get(ARTICLES).param("categoryId", future.getId().toString()), null)
                .andExpect(jsonPath("$.totalItems").value(0));
        send("customer", get(ARTICLES).param("categoryId", category.getId().toString()).param("q", " ORIGINAL "), null)
                .andExpect(jsonPath("$.items[0].title").value("Book a visit"));
        send("editor", get(ARTICLES).param("scope", "management").param("q", "private"), null)
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].revision").value(2))
                .andExpect(jsonPath("$.items[0].hasDraft").value(true));
    }

    @Test
    void hiddenArticlesAreIndistinguishableFromMissingOnes() throws Exception {
        var draft = create("Future");
        var live = publish(create("Old"));
        send("editor", post(ARTICLES + "/" + live.id() + "/publication"),
                Map.of("action", "ARCHIVE", "expectedVersion", live.version())).andExpect(status().isOk());
        for (UUID id : new UUID[]{draft.id(), live.id(), UUID.randomUUID()}) {
            send("customer", get(ARTICLES + "/" + id), null).andExpect(status().isNotFound())
                    .andExpect(jsonPath("$.code").value("ARTICLE_NOT_FOUND"));
        }
        send("customer", get(ARTICLES), null).andExpect(jsonPath("$.totalItems").value(0));
        send("customer", get(ARTICLES + "?scope=management"), null).andExpect(status().isForbidden());
        account("reviewer", "ADMINISTRATOR", "REVIEW_HELP");
        send("reviewer", get(ARTICLES + "?scope=management"), null)
                .andExpect(jsonPath("$.totalItems").value(2));
        send("reviewer", get(ARTICLES + "/" + draft.id() + "?scope=management"), null)
                .andExpect(jsonPath("$.title").value("Future"));
    }

    @Test
    void paginationIsStableAndSearchTreatsWildcardCharactersAsText() throws Exception {
        publish(create("Fees 50%_off!"));
        publish(create("Fees 500 off!"));
        create("Fees draft");
        var first = pageId(0);
        var second = pageId(1);
        assertThat(second).isNotEqualTo(first);
        assertThat(pageId(0)).isEqualTo(first);
        send("customer", get(ARTICLES).param("q", "%_OFF!"), null).andExpect(jsonPath("$.totalItems").value(1));
        send("customer", get(ARTICLES + "?page=2&size=1"), null)
                .andExpect(jsonPath("$.items").isEmpty()).andExpect(jsonPath("$.totalItems").value(2));
    }

    private String pageId(int page) throws Exception {
        String result = send("customer", get(ARTICLES + "?q=fees&size=1&page=" + page), null)
                .andExpect(status().isOk()).andExpect(jsonPath("$.totalItems").value(2))
                .andExpect(jsonPath("$.items.length()").value(1)).andReturn().getResponse().getContentAsString();
        return json.readTree(result).get("items").get(0).get("id").asString();
    }

    @Test
    void validatesPagingAndFilters() throws Exception {
        for (String params : new String[]{"page=-1", "size=101", "size=0", "page=2147483647", "categoryId=bad"}) {
            send("customer", get(ARTICLES + "?" + params), null).andExpect(status().isBadRequest());
        }
    }
}
