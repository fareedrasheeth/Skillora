package com.skillora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.AccountStatus;
import com.skillora.identity.mail.MailGateway;
import com.skillora.identity.security.JwtService;
import com.skillora.identity.security.Roles;
import com.skillora.professional.ScheduleEvent;
import com.skillora.professional.ScheduleEventRepository;
import com.skillora.professional.ServiceRequest;
import com.skillora.professional.ServiceRequestRepository;
import com.skillora.professional.WorkOrder;
import com.skillora.professional.WorkOrderRepository;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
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
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(ProfessionalModuleIntegrationTest.MailCfg.class)
class ProfessionalModuleIntegrationTest {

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
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;
    @Autowired ServiceRequestRepository serviceRequests;
    @Autowired ScheduleEventRepository scheduleEvents;
    @Autowired WorkOrderRepository workOrders;

    private record ProSession(UUID id, String token) {}

    private ProSession registerPro() throws Exception {
        String email = "pro-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Nimal Perera",
                                "email", email,
                                "phone", "+94 77 555 0186",
                                "password", "StrongPass123!",
                                "role", "PROFESSIONAL",
                                "trade", "AC technician"))))
                .andExpect(status().isCreated());
        String code = mail.codes.get(email);
        var res = mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "code", code))))
                .andExpect(status().isOk())
                .andReturn();
        var tree = mapper.readTree(res.getResponse().getContentAsString());
        return new ProSession(UUID.fromString(tree.get("professional").get("id").asText()),
                tree.get("accessToken").asText());
    }

    private String uploadPdf(String token, String purpose) throws Exception {
        byte[] pdf = "%PDF-1.4\n1 0 obj<<>>endobj\n".getBytes(StandardCharsets.ISO_8859_1);
        var file = new MockMultipartFile("files", "doc.pdf", "application/pdf", pdf);
        var res = mvc.perform(multipart("/api/v1/files")
                        .file(file)
                        .param("purpose", purpose)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated())
                .andReturn();
        return mapper.readTree(res.getResponse().getContentAsString()).get("items").get(0).get("id").asText();
    }

    private String createAdminToken() {
        Account admin = new Account("admin-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com",
                "Test Admin", encoder.encode("AdminPass123!"), Instant.now());
        admin.setStatus(AccountStatus.ACTIVE);
        admin.setEmailVerified(true);
        admin.getRoles().add(Roles.ADMINISTRATOR);
        accounts.save(admin);
        return jwt.issue(admin).token();
    }

    @Test
    void profileCategoriesSkillsPortfolioAndVerificationFlow() throws Exception {
        var pro = registerPro();
        var other = registerPro();

        // Public categories & skills
        mvc.perform(get("/api/v1/service-categories"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items.length()").value(6));
        mvc.perform(get("/api/v1/skills").param("q", "hvac"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("ac_servicing"));

        // Profile update & category select
        mvc.perform(put("/api/v1/professionals/me")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Nimal Perera",
                                "trade", "AC technician",
                                "phone", "+94 77 555 0186",
                                "location", "Nugegoda",
                                "experience", "6 years"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.location").value("Nugegoda"));

        mvc.perform(put("/api/v1/professionals/me/category")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("categoryId", "air-conditioning"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.serviceCategoryId").value("air-conditioning"));

        // Portfolio skills alias resolution + sample CRUD + evidence file
        String portFile = uploadPdf(pro.token(), "PORTFOLIO_EVIDENCE");
        mvc.perform(put("/api/v1/professionals/me/portfolio")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "skills", List.of("HVAC servicing", "Leak testing", "hvac servicing"),
                                "portfolioSamples", List.of(Map.of(
                                        "title", "Inverter install",
                                        "description", "Installed 12000 BTU split AC",
                                        "evidenceReference", "https://example.com/evidence",
                                        "evidenceFileId", portFile))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skills.length()").value(2))
                .andExpect(jsonPath("$.skillIds[0]").value("ac_servicing"));

        var sampleRes = mvc.perform(post("/api/v1/professionals/me/portfolio/samples")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "title", "Split AC repair",
                                "description", "Repaired capacitor"))))
                .andExpect(status().isCreated())
                .andReturn();
        String sampleId = mapper.readTree(sampleRes.getResponse().getContentAsString()).get("id").asText();

        mvc.perform(delete("/api/v1/professionals/me/portfolio/samples/" + sampleId)
                        .header("Authorization", "Bearer " + other.token()))
                .andExpect(status().isNotFound());
        mvc.perform(delete("/api/v1/professionals/me/portfolio/samples/" + sampleId)
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isNoContent());

        // Verification submit + negative role review + admin approve
        String idDoc = uploadPdf(pro.token(), "PROFESSIONAL_VERIFICATION");
        String tradeDoc = uploadPdf(pro.token(), "PROFESSIONAL_VERIFICATION");
        var verRes = mvc.perform(post("/api/v1/professionals/me/verification")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "legalName", "Nimal Perera",
                                "identityFileId", idDoc,
                                "tradeCertificateFileId", tradeDoc))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("pending"))
                .andReturn();
        String verId = mapper.readTree(verRes.getResponse().getContentAsString()).get("id").asText();

        // Professional cannot self-approve
        mvc.perform(post("/api/v1/admin/verifications/" + verId + "/review")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("decision", "APPROVED"))))
                .andExpect(status().isForbidden());

        // Admin can read verification doc & approve
        String adminToken = createAdminToken();
        mvc.perform(get("/api/v1/files/" + idDoc + "/content")
                        .header("Authorization", "Bearer " + adminToken))
                .andExpect(status().isOk());

        mvc.perform(post("/api/v1/admin/verifications/" + verId + "/review")
                        .header("Authorization", "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "decision", "APPROVED",
                                "reviewNotes", "Documents verified"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("approved"));

        mvc.perform(get("/api/v1/professionals/me")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.verified").value(true));
    }

    @Test
    void quotesAvailabilityBookingsWorkOrdersHistoryAndEarningsFlow() throws Exception {
        var pro = registerPro();
        var other = registerPro();
        String srId = "SR-" + UUID.randomUUID().toString().substring(0, 6);
        serviceRequests.save(new ServiceRequest(srId, pro.id(), "air-conditioning", "Anjali Fernando",
                "Nugegoda", 1.2, "Wed 16 Dec", "Morning", "Leaking split AC",
                "AC leaking indoors", "Urgent", null, null, Instant.now()));

        // Submit quote, revise, check isolation
        var quoteRes = mvc.perform(post("/api/v1/service-requests/" + srId + "/quotes")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("description", "Labour", "amount", 3000),
                                        Map.of("description", "Hose", "amount", 1500)),
                                "total", 4500,
                                "warranty", "30 days"))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.total").value(4500))
                .andReturn();
        var qJson = mapper.readTree(quoteRes.getResponse().getContentAsString());
        String quoteId = qJson.get("id").asText();
        long qVersion = qJson.get("version").asLong();

        mvc.perform(get("/api/v1/quotes/" + quoteId)
                        .header("Authorization", "Bearer " + other.token()))
                .andExpect(status().isNotFound());

        mvc.perform(put("/api/v1/quotes/" + quoteId)
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("description", "Labour", "amount", 4000)),
                                "total", 4000,
                                "warranty", "60 days",
                                "expectedVersion", qVersion))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("revised"))
                .andExpect(jsonPath("$.total").value(4000));

        // Seed requested booking and verify availability conflict + confirm + work order
        String bookingId = "BK-" + UUID.randomUUID().toString().substring(0, 6);
        scheduleEvents.save(new ScheduleEvent(bookingId, pro.id(), "BOOKING", "wed", "16",
                "10:00", "11:30", 600, 690, "AC repair", "Anjali Fernando", "Nugegoda",
                "Fix drain hose", "REQUESTED", UUID.fromString(quoteId), Instant.now()));

        // Shrinking availability below booking returns 409 with conflicts list
        mvc.perform(put("/api/v1/professionals/me/availability")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "days", List.of("mon", "tue"),
                                "start", "09:00",
                                "end", "17:00",
                                "repeatWeekly", true))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("AVAILABILITY_CONFLICT"))
                .andExpect(jsonPath("$.conflicts[0].id").value(bookingId));

        // Confirm booking creates linked work order
        mvc.perform(post("/api/v1/bookings/" + bookingId + "/confirm")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("confirmed"))
                .andExpect(jsonPath("$.workOrderId").value(bookingId));

        // Dashboard loads cleanly
        mvc.perform(get("/api/v1/professionals/me/dashboard")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.nextBooking.id").value(bookingId));

        // Start work order, chat, submit completion evidence
        mvc.perform(post("/api/v1/work-orders/" + bookingId + "/start")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("IN_PROGRESS"));

        mvc.perform(post("/api/v1/conversations/" + bookingId + "/messages")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("body", "On my way now."))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.body").value("On my way now."));

        String evidenceId = uploadPdf(pro.token(), "WORK_COMPLETION_EVIDENCE");
        mvc.perform(post("/api/v1/work-orders/" + bookingId + "/completion")
                        .header("Authorization", "Bearer " + pro.token())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "summary", "Replaced drain hose and cleaned indoor coil thoroughly.",
                                "partsUsed", "Drain hose",
                                "evidenceFileId", evidenceId))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AWAITING_REVIEW"))
                .andExpect(jsonPath("$.completionSubmission.revision").value(1));

        // Mark completed with rating and verify history + earnings
        WorkOrder wo = workOrders.findById(bookingId).orElseThrow();
        wo.setStatus("COMPLETED");
        wo.setCompletedAt(Instant.now());
        wo.setCustomerRating(5);
        workOrders.save(wo);

        mvc.perform(get("/api/v1/professionals/me/completed-jobs")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalItems").value(1))
                .andExpect(jsonPath("$.items[0].rating").value(5));

        mvc.perform(get("/api/v1/professionals/me/earnings")
                        .header("Authorization", "Bearer " + pro.token()))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4000))
                .andExpect(jsonPath("$.jobCount").value(1))
                .andExpect(jsonPath("$.averageRating").value(5.0));
    }
}
