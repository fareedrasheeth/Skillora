package lk.skillora.support.help;

import lk.skillora.support.ticket.TicketCategory;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class TemplateSearchTest extends HelpApiTest {
    private static final String PATH = "/api/v1/support/response-templates";
    private TicketCategory booking;

    @BeforeEach
    void saveTemplates() {
        account("agent", OFFICER, null);
        booking = new TicketCategory("Template visit");
        var payment = new TicketCategory("Template payment");
        entities.persist(booking);
        entities.persist(payment);
        entities.persist(new ResponseTemplate(editor, booking, "Visit date", "When will you arrive?", true));
        entities.persist(new ResponseTemplate(editor, booking, "Schedule", "What was the date?", true));
        entities.persist(new ResponseTemplate(editor, payment, "Payment date", "Check 50%_off", true));
        entities.persist(new ResponseTemplate(editor, booking, "Private date", "Hidden", false));
        entities.flush();
    }

    @Test
    void filtersTitleAndBodyByCategoryBeforePaging() throws Exception {
        String query = PATH + "?size=1&q=DATE&categoryId=" + booking.getId();
        send("agent", get(query), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2)).andExpect(jsonPath("$.items.length()").value(1))
                .andExpect(jsonPath("$.items[0].active").value(true));
        send("agent", get(query + "&page=2"), null).andExpect(jsonPath("$.items").isEmpty());
        send("agent", get(PATH).param("q", "%_off"), null).andExpect(jsonPath("$.totalItems").value(1));
        send("agent", get(PATH + "?size=0"), null).andExpect(status().isBadRequest());
    }

    @Test
    void inactiveRepliesRequireExplicitManagerAccess() throws Exception {
        send("agent", get(PATH), null).andExpect(jsonPath("$.totalItems").value(3));
        send("agent", get(PATH + "?active=false"), null).andExpect(status().isForbidden());
        send("editor", get(PATH + "?active=false"), null).andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].title").value("Private date"));
        send("customer", get(PATH), null).andExpect(status().isForbidden());
    }
}
