package com.skillora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.audit.AuditEventRepository;
import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.AccountStatus;
import com.skillora.identity.mail.MailGateway;
import com.skillora.notifications.NotificationCommand;
import com.skillora.notifications.NotificationService;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(FoundationIntegrationTest.TestMailConfig.class)
class FoundationIntegrationTest {

    private static final Pattern CODE_PATTERN = Pattern.compile("(\\d{6})");

    @TestConfiguration
    static class TestMailConfig {
        @Bean
        @Primary
        CapturingMailGateway capturingMailGateway() {
            return new CapturingMailGateway();
        }
    }

    static class CapturingMailGateway implements MailGateway {
        final Map<String, String> lastCodes = new ConcurrentHashMap<>();

        @Override
        public void send(String to, String subject, String body) {
            Matcher m = CODE_PATTERN.matcher(body);
            if (m.find()) {
                lastCodes.put(to.toLowerCase(), m.group(1));
            }
        }
    }

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired CapturingMailGateway mail;
    @Autowired AccountRepository accounts;
    @Autowired NotificationService notifications;
    @Autowired AuditEventRepository auditEvents;

    private String uniqueEmail(String prefix) {
        return prefix + "-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
    }

    @BeforeEach
    void clearMail() {
        mail.lastCodes.clear();
    }

    private String registerAndVerify(String email, String password) throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Nimal Perera",
                                "email", email,
                                "phone", "+94 77 555 0186",
                                "password", password,
                                "role", "PROFESSIONAL",
                                "trade", "AC technician"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("PENDING_VERIFICATION"));

        String code = mail.lastCodes.get(email.toLowerCase());
        assertThat(code).matches("\\d{6}");

        MvcResult verify = mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "code", code))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty())
                .andExpect(jsonPath("$.professional.email").value(email.toLowerCase()))
                .andReturn();
        return mapper.readTree(verify.getResponse().getContentAsString()).get("accessToken").asText();
    }

    @Test
    void healthEndpointAndRequestIdWork() throws Exception {
        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(header().exists("X-Request-Id"))
                .andExpect(jsonPath("$.status").value("UP"));
    }

    @Test
    void registrationValidationRoleRestrictionAndDuplicateCheck() throws Exception {
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Bad Role",
                                "email", uniqueEmail("admin"),
                                "password", "securepass123",
                                "role", "ADMINISTRATOR"))))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("ROLE_NOT_ALLOWED"))
                .andExpect(jsonPath("$.requestId").isNotEmpty());

        String email = uniqueEmail("dup");
        String body = mapper.writeValueAsString(Map.of(
                "fullName", "Nimal Perera",
                "email", email,
                "password", "securepass123",
                "role", "PROFESSIONAL"));
        mvc.perform(post("/api/v1/auth/register")
                        .header("Idempotency-Key", "reg-key-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isCreated());

        // Different key -> conflict
        mvc.perform(post("/api/v1/auth/register")
                        .header("Idempotency-Key", "reg-key-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(body))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("EMAIL_ALREADY_REGISTERED"));
    }

    @Test
    void loginLockoutSuspensionAppealAndPasswordResetRevokesOldToken() throws Exception {
        String email = uniqueEmail("auth");
        String oldToken = registerAndVerify(email, "InitialPass123!");

        // Wrong password 3 times (test profile max-failed-logins=3) locks account
        for (int i = 0; i < 3; i++) {
            mvc.perform(post("/api/v1/auth/login")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(mapper.writeValueAsString(Map.of("email", email, "password", "wrong-pass"))))
                    .andExpect(status().isUnauthorized())
                    .andExpect(jsonPath("$.code").value("INVALID_CREDENTIALS"));
        }
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "password", "InitialPass123!"))))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("ACCOUNT_LOCKED"));

        // Password reset clears lockout, changes password, and revokes old JWT
        mvc.perform(post("/api/v1/auth/password-reset/request")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accepted").value(true));

        String resetCode = mail.lastCodes.get(email.toLowerCase());
        mvc.perform(post("/api/v1/auth/password-reset/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "email", email,
                                "code", resetCode,
                                "newPassword", "NewSecret456!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reset").value(true));

        mvc.perform(get("/api/v1/notifications")
                        .header("Authorization", "Bearer " + oldToken))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.code").value("TOKEN_REVOKED"));

        // Sign in with new password works
        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "password", "NewSecret456!"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.accessToken").isNotEmpty());

        // Suspend account -> 423 with suspensionReference -> appeal succeeds
        Account acc = accounts.findByEmail(email.toLowerCase()).orElseThrow();
        acc.setStatus(AccountStatus.SUSPENDED);
        acc.setSuspensionRef("SUSP-2026-009");
        acc.setSuspendedAt(Instant.now());
        accounts.save(acc);

        mvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "password", "NewSecret456!"))))
                .andExpect(status().isLocked())
                .andExpect(jsonPath("$.code").value("ACCOUNT_SUSPENDED"))
                .andExpect(jsonPath("$.suspensionReference").value("SUSP-2026-009"));

        mvc.perform(post("/api/v1/support/suspension-appeals")
                        .header("Idempotency-Key", "appeal-" + UUID.randomUUID())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "email", email,
                                "suspensionRef", "SUSP-2026-009",
                                "grounds", "I submitted valid trade certificates and request a manual review."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("SUBMITTED"));

        assertThat(auditEvents.count()).isGreaterThan(0);
    }

    @Test
    void protectedFilesAndNotificationsEnforceIsolationDedupAndIdempotency() throws Exception {
        String emailA = uniqueEmail("pro-a");
        String emailB = uniqueEmail("pro-b");
        String tokenA = registerAndVerify(emailA, "Password123!");
        String tokenB = registerAndVerify(emailB, "Password123!");

        byte[] pdfBytes = "%PDF-1.4\n1 0 obj<<>>endobj\n".getBytes(StandardCharsets.ISO_8859_1);
        MockMultipartFile validPdf = new MockMultipartFile("files", "cert.pdf", "application/pdf", pdfBytes);
        String idemKey = "upload-" + UUID.randomUUID();

        MvcResult upload1 = mvc.perform(multipart("/api/v1/files")
                        .file(validPdf)
                        .param("purpose", "PROFESSIONAL_VERIFICATION")
                        .header("Authorization", "Bearer " + tokenA)
                        .header("Idempotency-Key", idemKey))
                .andExpect(status().isCreated())
                .andReturn();
        String fileId = mapper.readTree(upload1.getResponse().getContentAsString())
                .get("items").get(0).get("id").asText();

        // Same key + same request returns same file id
        MvcResult upload2 = mvc.perform(multipart("/api/v1/files")
                        .file(validPdf)
                        .param("purpose", "PROFESSIONAL_VERIFICATION")
                        .header("Authorization", "Bearer " + tokenA)
                        .header("Idempotency-Key", idemKey))
                .andExpect(status().isCreated())
                .andReturn();
        assertThat(mapper.readTree(upload2.getResponse().getContentAsString())
                .get("items").get(0).get("id").asText()).isEqualTo(fileId);

        // Same key + different purpose -> 409 IDEMPOTENCY_KEY_REUSED
        mvc.perform(multipart("/api/v1/files")
                        .file(validPdf)
                        .param("purpose", "PORTFOLIO_EVIDENCE")
                        .header("Authorization", "Bearer " + tokenA)
                        .header("Idempotency-Key", idemKey))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));

        // Spoofed MIME rejected
        MockMultipartFile spoofed = new MockMultipartFile("files", "fake.pdf", "application/pdf",
                "not a pdf at all".getBytes(StandardCharsets.UTF_8));
        mvc.perform(multipart("/api/v1/files")
                        .file(spoofed)
                        .param("purpose", "PROFESSIONAL_VERIFICATION")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("UNSUPPORTED_FILE_TYPE"));

        // Owner can download, other professional gets 404
        mvc.perform(get("/api/v1/files/" + fileId + "/content")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk());
        mvc.perform(get("/api/v1/files/" + fileId + "/content")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        // Notifications dedup + mark read + isolation
        UUID accountA = accounts.findByEmail(emailA.toLowerCase()).orElseThrow().getId();
        var cmd = NotificationCommand.inApp(accountA, "evt-dedup-1", "SERVICE_REQUEST", "New request",
                "SR-1 near you", "SERVICE_REQUEST", "SR-1");
        assertThat(notifications.notify(cmd)).isPresent();
        assertThat(notifications.notify(cmd)).isEmpty();

        MvcResult listA = mvc.perform(get("/api/v1/notifications")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andReturn();
        JsonNode notif = mapper.readTree(listA.getResponse().getContentAsString()).get("items").get(0);
        String notifId = notif.get("id").asText();

        mvc.perform(put("/api/v1/notifications/" + notifId + "/read")
                        .header("Authorization", "Bearer " + tokenB))
                .andExpect(status().isNotFound());

        mvc.perform(put("/api/v1/notifications/" + notifId + "/read")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isNoContent());

        mvc.perform(get("/api/v1/notifications/unread-count")
                        .header("Authorization", "Bearer " + tokenA))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.unread").value(0));
    }
}
