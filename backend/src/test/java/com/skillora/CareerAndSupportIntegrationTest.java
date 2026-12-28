package com.skillora;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.identity.mail.MailGateway;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(CareerAndSupportIntegrationTest.MailCfg.class)
class CareerAndSupportIntegrationTest {

    private static final Pattern CODE = Pattern.compile("(\\d{6})");

    @TestConfiguration
    static class MailCfg {
        @Bean @Primary CapturingMail mail() { return new CapturingMail(); }
    }

    static class CapturingMail implements MailGateway {
        final Map<String, String> codes = new ConcurrentHashMap<>();
        @Override public void send(String to, String subject, String body) {
            Matcher m = CODE.matcher(body);
            if (m.find()) codes.put(to.toLowerCase(), m.group(1));
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired CapturingMail mail;

    private String registerPro() throws Exception {
        String email = "cs-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Sahan Silva",
                                "email", email,
                                "password", "StrongPass123!",
                                "role", "PROFESSIONAL"))))
                .andExpect(status().isCreated());
        var res = mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "code", mail.codes.get(email)))))
                .andExpect(status().isOk())
                .andReturn();
        return mapper.readTree(res.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void careerMatchingSkillGapsTrainingAndApplicationsWork() throws Exception {
        String token = registerPro();
        mvc.perform(put("/api/v1/professionals/me/portfolio")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "skills", List.of("AC servicing", "Leak testing")))))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/vacancies").param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));

        mvc.perform(get("/api/v1/vacancy-matches").param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].vacancy.id").value("VAC-204"));

        mvc.perform(get("/api/v1/vacancies/VAC-204/skill-gaps")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataStatus").value("AVAILABLE"))
                .andExpect(jsonPath("$.required.missing[0].id").value("electrical_diagnostics"));

        mvc.perform(get("/api/v1/vacancies/VAC-205/skill-gaps")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataStatus").value("INSUFFICIENT_DATA"));

        mvc.perform(get("/api/v1/vacancies/VAC-204/training-recommendations")
                        .param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.dataStatus").value("AVAILABLE"))
                .andExpect(jsonPath("$.items[0].id").value("TR-001"));

        // Apply once -> 201, duplicate -> 409
        String motivation = "Six years servicing split and inverter AC systems across Colombo.";
        mvc.perform(post("/api/v1/vacancies/VAC-204/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("motivation", motivation))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUBMITTED"));

        mvc.perform(post("/api/v1/vacancies/VAC-204/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("motivation", motivation))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("ALREADY_APPLIED"));

        // Unknown mandatory eligibility rejected
        mvc.perform(post("/api/v1/vacancies/VAC-205/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("motivation", motivation))))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("ELIGIBILITY_NOT_CONFIRMED"));
    }

    @Test
    void supportTicketsMessagesReadMarkersIsolationAndHelpCentreWork() throws Exception {
        String tokenA = registerPro();
        String tokenB = registerPro();

        // Public help centre
        mvc.perform(get("/api/v1/help/articles").param("page", "0").param("size", "20").param("q", "verification"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("verification-help"));

        mvc.perform(put("/api/v1/help/articles/verification-help/feedback")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("helpful", true))))
                .andExpect(status().isOk());

        mvc.perform(get("/api/v1/help/articles/verification-help")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.userHelpful").value(true));

        // Scope check: professional cannot request scope=all
        mvc.perform(get("/api/v1/support/tickets").param("scope", "all").param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isForbidden());

        // Create ticket, list own, reply, read marker, isolation
        var created = mvc.perform(post("/api/v1/support/tickets")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "subject", "Verification help",
                                "description", "Could you guide me on uploading my trade certificate?",
                                "categoryId", "verification"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("OPEN"))
                .andReturn();
        var tJson = mapper.readTree(created.getResponse().getContentAsString());
        String ticketId = tJson.get("id").asText();

        mvc.perform(get("/api/v1/support/tickets/" + ticketId)
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        var msgRes = mvc.perform(post("/api/v1/support/tickets/" + ticketId + "/messages")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("body", "Adding my follow-up question."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.sequence").value(2))
                .andReturn();
        String msgId = mapper.readTree(msgRes.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(put("/api/v1/support/tickets/" + ticketId + "/conversation/read")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("throughMessageId", msgId))))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/v1/support/tickets/" + ticketId + "/conversation")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.readThroughMessageId").value(msgId));

        // Feedback before resolved -> 409
        mvc.perform(post("/api/v1/support/tickets/" + ticketId + "/feedback")
                        .header("Authorization", "Bearer " + tokenA)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("rating", 5, "comment", "Great"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("TICKET_NOT_RESOLVED"));
    }
}
