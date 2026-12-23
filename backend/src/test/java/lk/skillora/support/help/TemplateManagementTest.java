package lk.skillora.support.help;

import lk.skillora.support.ticket.TicketCategory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.ResultActions;

import java.util.HashMap;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TemplateManagementTest extends HelpApiTest {
    private static final String TEMPLATES = "/api/v1/support/response-templates";
    private final Map<String, Object> fields = new HashMap<>();
    private TicketCategory bookings;

    @BeforeEach
    void prepareTemplate() {
        bookings = new TicketCategory("Template bookings");
        entities.persist(bookings);
        entities.flush();
        fields.put("title", "  Booking date  ");
        fields.put("body", " What date did you book? ");
        fields.put("categoryId", bookings.getId());
        fields.put("active", false);
    }

    private TemplateView view(ResultActions response) throws Exception {
        return json.readValue(response.andReturn().getResponse().getContentAsString(), TemplateView.class);
    }

    private TemplateView createTemplate() throws Exception {
        return view(send("editor", post(TEMPLATES), fields).andExpect(status().isCreated()));
    }

    @Test
    void officersWithPermissionCanEditActivateAndRetireTemplates() throws Exception {
        var draft = createTemplate();
        assertThat(draft.title()).isEqualTo("Booking date");
        assertThat(draft.body()).isEqualTo("What date did you book?");
        assertThat(draft.active()).isFalse();
        var target = new TicketCategory("Template payments");
        entities.persist(target);
        entities.flush();
        var second = account("second", OFFICER, "MANAGE_CONTENT");
        String path = TEMPLATES + "/" + draft.id();
        var edited = view(send("second", patch(path), Map.of("title", "Payment date", "body", "When did you pay?",
                "active", true, "categoryId", target.getId(), "expectedVersion", draft.version()))
                .andExpect(status().isOk()).andExpect(jsonPath("$.managedByAccountId").doesNotHaveJsonPath()));
        assertThat(edited.active()).isTrue();
        assertThat(edited.categoryId()).isEqualTo(target.getId());
        assertThat(edited.version()).isGreaterThan(draft.version());
        entities.clear();
        assertThat(entities.find(ResponseTemplate.class, draft.id()).getManagedByAccountId()).isEqualTo(second);
        var retired = view(send("editor", patch(path), Map.of("active", false, "expectedVersion", edited.version()))
                .andExpect(status().isOk()));
        assertThat(retired.active()).isFalse();
        assertThat(retired.body()).isEqualTo("When did you pay?");
        assertThat(retired.title()).isEqualTo("Payment date");
    }

    @Test
    void staleEditsCannotReplaceAnUpdatedTemplate() throws Exception {
        var saved = createTemplate();
        String path = TEMPLATES + "/" + saved.id();
        send("editor", patch(path), Map.of("body", "First edit", "expectedVersion", saved.version()))
                .andExpect(status().isOk());
        entities.clear();
        send("editor", patch(path), Map.of("body", "Stale edit", "expectedVersion", saved.version()))
                .andExpect(status().isConflict()).andExpect(jsonPath("$.code").value("STALE_TEMPLATE"));
        assertThat(entities.find(ResponseTemplate.class, saved.id()).getBody()).isEqualTo("First edit");
    }

    @Test
    void anInactiveCategoryBlocksActivationButAllowsRetiringAnExistingTemplate() throws Exception {
        fields.put("active", true);
        var saved = createTemplate();
        bookings.deactivate();
        entities.flush();
        String path = TEMPLATES + "/" + saved.id();
        var retired = view(send("editor", patch(path), Map.of("active", false, "expectedVersion", saved.version()))
                .andExpect(status().isOk()));
        send("editor", patch(path), Map.of("active", true, "expectedVersion", retired.version()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.fieldErrors.categoryId").exists());
        send("editor", post(TEMPLATES), fields).andExpect(status().isBadRequest());
    }

    @Test
    void validatesRequiredFieldsIdentifiersAndPartialUpdates() throws Exception {
        for (String name : fields.keySet()) {
            var copy = new HashMap<>(fields);
            copy.remove(name);
            send("editor", post(TEMPLATES), copy).andExpect(status().isBadRequest());
        }
        String path = TEMPLATES + "/" + UUID.randomUUID();
        send("editor", patch(path), Map.of("active", false)).andExpect(status().isBadRequest());
        send("editor", patch(path), Map.of("expectedVersion", 1)).andExpect(status().isBadRequest());
        send("editor", patch(path), Map.of("expectedVersion", 1, "body", "  ")).andExpect(status().isBadRequest());
        send("editor", patch(path), Map.of("expectedVersion", 1, "active", false)).andExpect(status().isNotFound());
        fields.put("categoryId", category.getId());
        send("editor", post(TEMPLATES), fields).andExpect(status().isBadRequest());
        fields.put("active", "yes");
        send("editor", post(TEMPLATES), fields).andExpect(status().isBadRequest());
    }

    @Test
    void onlyContentOfficersCanWrite() throws Exception {
        account("officer", OFFICER, null);
        send("officer", post(TEMPLATES), fields).andExpect(status().isForbidden());
        var saved = createTemplate();
        jdbc.update("UPDATE support_content_access SET active = FALSE WHERE account_id = ?", editor);
        send("editor", patch(TEMPLATES + "/" + saved.id()), Map.of("active", true, "expectedVersion", saved.version()))
                .andExpect(status().isForbidden());
    }
}
