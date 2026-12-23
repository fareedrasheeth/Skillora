package lk.skillora.support.help;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.test.web.servlet.ResultActions;

import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class ArticleFeedbackTest extends HelpApiTest {
    private ResultActions vote(String token, ArticleView article, boolean helpful) throws Exception {
        return send(token, put(ARTICLES + "/" + article.id() + "/feedback"),
                Map.of("helpful", helpful, "revision", article.revision()));
    }

    @ParameterizedTest
    @ValueSource(strings = {"CUSTOMER", "PROFESSIONAL", "COMPANY"})
    void repeatedVotesReplaceOnlyTheCurrentReadersChoice(String role) throws Exception {
        var live = publish(create("Profile"));
        account("reader", role, null);
        String path = ARTICLES + "/" + live.id();
        send("customer", put(path + "/feedback"), Map.of("helpful", true)).andExpect(status().isNoContent());
        vote("reader", live, true).andExpect(status().isNoContent());
        vote("reader", live, false).andExpect(status().isNoContent());
        vote("reader", live, false).andExpect(status().isNoContent());
        entities.flush();
        entities.clear();
        send("customer", get(path), null).andExpect(jsonPath("$.helpful").value(true));
        send("reader", get(path), null).andExpect(jsonPath("$.helpful").value(false));
        send("editor", get(path), null).andExpect(jsonPath("$.helpful").doesNotHaveJsonPath());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM article_feedback", Integer.class)).isEqualTo(2);
    }

    @Test
    void newPublicationRequiresANewChoiceAndAnOldScreenCannotVoteOnIt() throws Exception {
        var first = publish(create("Original"));
        String path = ARTICLES + "/" + first.id();
        var next = article(send("editor", put(path), Map.of("title", "Replacement", "content", "New",
                "expectedVersion", first.version(), "categoryId", first.categoryId())).andExpect(status().isOk()));
        vote("customer", first, true).andExpect(status().isNoContent());
        var second = publish(next);
        vote("customer", first, false).andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("STALE_REVISION"));
        send("customer", get(path), null).andExpect(jsonPath("$.helpful").doesNotHaveJsonPath());
        vote("customer", second, false).andExpect(status().isNoContent());
        entities.flush();
        assertThat(jdbc.queryForList("""
                SELECT f.helpful FROM article_feedback f JOIN knowledge_article_revision r ON r.id = f.revision_id
                WHERE r.article_id = ? ORDER BY r.revision
                """, Boolean.class, first.id())).containsExactly(true, false);
    }

    @Test
    void rejectsUnpublishedArticlesAndNonReaders() throws Exception {
        var draft = create("Draft");
        vote("customer", draft, true).andExpect(status().isNotFound());
        var live = publish(draft);
        vote("editor", live, true).andExpect(status().isForbidden());
        send("editor", post(ARTICLES + "/" + live.id() + "/publication"),
                Map.of("action", "ARCHIVE", "expectedVersion", live.version())).andExpect(status().isOk());
        vote("customer", live, false).andExpect(status().isNotFound());
        send("customer", put(ARTICLES + "/" + UUID.randomUUID() + "/feedback"), Map.of("helpful", true))
                .andExpect(status().isNotFound());
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM article_feedback", Integer.class)).isZero();
    }

    @Test
    void validatesTheChoiceAndRejectsSuppliedIdentities() throws Exception {
        String path = ARTICLES + "/" + publish(create("Title")).id() + "/feedback";
        send("customer", put(path), Map.of()).andExpect(status().isBadRequest());
        send("customer", put(path), Map.of("helpful", "true")).andExpect(status().isBadRequest());
        send("customer", put(path), Map.of("helpful", true, "accountId", editor)).andExpect(status().isBadRequest());
        send("customer", put(path), Map.of("helpful", true, "revision", 0)).andExpect(status().isBadRequest());
    }
}
