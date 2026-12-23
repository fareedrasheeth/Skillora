package lk.skillora.support.help;

import org.junit.jupiter.api.Test;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

class HelpPermissionsTest extends HelpApiTest {
    @Test
    void exposesOnlyCurrentManagementAccess() throws Exception {
        String path = "/api/v1/help/permissions";
        send("customer", get(path), null).andExpect(status().isOk()).andExpect(jsonPath("$.canManage").value(false));
        send("editor", get(path), null).andExpect(status().isOk()).andExpect(jsonPath("$.canManage").value(true));
        jdbc.update("UPDATE support_content_access SET active = false WHERE account_id = ?", editor);
        send("editor", get(path), null).andExpect(status().isOk()).andExpect(jsonPath("$.canManage").value(false));
    }
}
