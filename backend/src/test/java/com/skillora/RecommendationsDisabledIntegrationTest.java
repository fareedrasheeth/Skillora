package com.skillora;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.AccountStatus;
import com.skillora.identity.security.JwtService;
import com.skillora.identity.security.Roles;
import java.time.Instant;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties = "skillora.recommendations.enabled=false")
@AutoConfigureMockMvc
@ActiveProfiles("test")
class RecommendationsDisabledIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;
    @Autowired ObjectMapper mapper;

    @Test
    void disabledRecommendationsReturn503WhileVacancyBrowsingContinues() throws Exception {
        Account pro = new Account("rec-off-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com",
                "Rec Test", encoder.encode("StrongPass123!"), Instant.now());
        pro.setStatus(AccountStatus.ACTIVE);
        pro.setEmailVerified(true);
        pro.getRoles().add(Roles.PROFESSIONAL);
        accounts.save(pro);
        String token = jwt.issue(pro).token();

        // Ordinary vacancy browsing still succeeds
        mvc.perform(get("/api/v1/vacancies").param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(2));

        // Optional recommendation routes return explicit 503
        mvc.perform(get("/api/v1/vacancy-matches").param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("RECOMMENDATIONS_UNAVAILABLE"));

        mvc.perform(get("/api/v1/vacancies/VAC-204/skill-gaps")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("RECOMMENDATIONS_UNAVAILABLE"));

        mvc.perform(get("/api/v1/vacancies/VAC-204/training-recommendations")
                        .param("page", "0").param("size", "20")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isServiceUnavailable())
                .andExpect(jsonPath("$.code").value("RECOMMENDATIONS_UNAVAILABLE"));
    }
}
