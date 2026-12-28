package com.skillora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.identity.mail.MailGateway;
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
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

/** End-to-end journey covering all 8 Sundhoos Professional Management deliverables. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(ProfessionalJourneyE2EIntegrationTest.MailCfg.class)
class ProfessionalJourneyE2EIntegrationTest {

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
    @Autowired ServiceRequestRepository serviceRequests;
    @Autowired ScheduleEventRepository scheduleEvents;
    @Autowired WorkOrderRepository workOrders;

    private String uploadPdf(String token, String purpose) throws Exception {
        byte[] pdf = "%PDF-1.4\n1 0 obj<<>>endobj\n".getBytes(StandardCharsets.ISO_8859_1);
        var file = new MockMultipartFile("files", "evidence.pdf", "application/pdf", pdf);
        var res = mvc.perform(multipart("/api/v1/files")
                        .file(file).param("purpose", purpose)
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isCreated()).andReturn();
        return mapper.readTree(res.getResponse().getContentAsString()).get("items").get(0).get("id").asText();
    }

    @Test
    void fullSundhoosProfessionalJourneySucceedsEndToEnd() throws Exception {
        // 1. Register, verify email, update profile, select category, load dashboard
        String email = "journey-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com";
        mvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Nimal Perera", "email", email,
                                "phone", "+94 77 555 0186", "password", "JourneyPass123!",
                                "role", "PROFESSIONAL", "trade", "AC technician"))))
                .andExpect(status().isCreated());
        var verified = mvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of("email", email, "code", mail.codes.get(email)))))
                .andExpect(status().isOk()).andReturn();
        var vTree = mapper.readTree(verified.getResponse().getContentAsString());
        UUID accountId = UUID.fromString(vTree.get("professional").get("id").asText());
        String token = vTree.get("accessToken").asText();

        mvc.perform(put("/api/v1/professionals/me")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "fullName", "Nimal Perera", "trade", "AC technician",
                                "phone", "+94 77 555 0186", "location", "Nugegoda",
                                "experience", "6 years", "serviceCategoryId", "air-conditioning"))))
                .andExpect(status().isOk());

        // 2. Skills & portfolio with protected file evidence
        String portfolioFile = uploadPdf(token, "PORTFOLIO_EVIDENCE");
        mvc.perform(put("/api/v1/professionals/me/portfolio")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "skills", List.of("AC servicing", "Leak testing"),
                                "portfolioSamples", List.of(Map.of(
                                        "title", "Inverter installation",
                                        "description", "Installed wall-mounted inverter AC",
                                        "evidenceFileId", portfolioFile))))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.skillIds[0]").value("ac_servicing"));

        // 3. Certificate upload & verification submission
        String idDoc = uploadPdf(token, "PROFESSIONAL_VERIFICATION");
        String certDoc = uploadPdf(token, "PROFESSIONAL_VERIFICATION");
        mvc.perform(post("/api/v1/professionals/me/verification")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "legalName", "Nimal Perera",
                                "identityFileId", idDoc,
                                "tradeCertificateFileId", certDoc))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("pending"));

        // 4. Service request inspection & itemised quotation
        String srId = "SR-E2E-" + UUID.randomUUID().toString().substring(0, 5);
        serviceRequests.saveAndFlush(new ServiceRequest(srId, accountId, "air-conditioning", "Anjali Fernando",
                "Nugegoda", 1.2, "Wed 16 Dec", "Morning", "Leaking split AC", "Drain hose check",
                "Urgent", null, null, Instant.now()));
        var quoteRes = mvc.perform(post("/api/v1/service-requests/" + srId + "/quotes")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "items", List.of(
                                        Map.of("description", "Inspection & labour", "amount", 3000),
                                        Map.of("description", "Drain hose", "amount", 1500)),
                                "total", 4500, "warranty", "30 days"))))
                .andExpect(status().isCreated()).andReturn();
        UUID quoteId = UUID.fromString(mapper.readTree(quoteRes.getResponse().getContentAsString()).get("id").asText());

        // 5. Availability, booking confirm, start & completion evidence
        mvc.perform(put("/api/v1/professionals/me/availability")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "days", List.of("mon", "tue", "wed", "thu", "fri"),
                                "start", "09:00", "end", "17:00", "repeatWeekly", true))))
                .andExpect(status().isOk());

        String bkId = "BK-E2E-" + UUID.randomUUID().toString().substring(0, 5);
        scheduleEvents.saveAndFlush(new ScheduleEvent(bkId, accountId, "BOOKING", "wed", "16",
                "10:00", "11:30", 600, 690, "AC repair", "Anjali Fernando", "Nugegoda",
                "Drain hose replacement", "REQUESTED", quoteId, Instant.now()));
        mvc.perform(post("/api/v1/bookings/" + bkId + "/confirm")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("confirmed"));

        mvc.perform(post("/api/v1/work-orders/" + bkId + "/start")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk());
        String evidenceFile = uploadPdf(token, "WORK_COMPLETION_EVIDENCE");
        mvc.perform(post("/api/v1/work-orders/" + bkId + "/completion")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "summary", "Replaced drain hose and verified zero leaks.",
                                "partsUsed", "Drain hose", "evidenceFileId", evidenceFile))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("AWAITING_REVIEW"));

        // 6. Completed job history, rating & earnings
        WorkOrder wo = workOrders.findById(bkId).orElseThrow();
        wo.setStatus("COMPLETED");
        wo.setCompletedAt(Instant.now());
        wo.setCustomerRating(5);
        workOrders.saveAndFlush(wo);
        mvc.perform(get("/api/v1/professionals/me/earnings")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.total").value(4500))
                .andExpect(jsonPath("$.averageRating").value(5.0));

        // 7. Career vacancy matches, skill gaps, training recommendations, application
        mvc.perform(get("/api/v1/vacancy-matches").param("page", "0").param("size", "10")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].vacancy.id").value("VAC-204"));
        mvc.perform(get("/api/v1/vacancies/VAC-204/training-recommendations")
                        .param("page", "0").param("size", "10")
                        .header("Authorization", "Bearer " + token))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.items[0].id").value("TR-001"));
        mvc.perform(post("/api/v1/vacancies/VAC-204/applications")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "motivation", "Experienced AC technician with 6 years of split-system service."))))
                .andExpect(status().isCreated());

        // 8. Support ticket linked to booking
        var ticketRes = mvc.perform(post("/api/v1/support/tickets")
                        .header("Authorization", "Bearer " + token)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "subject", "Help with booking",
                                "description", "Please review my booking reference for follow-up.",
                                "categoryId", "bookings",
                                "bookingId", bkId))))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.bookingId").value(bkId))
                .andReturn();
        assertThat(ticketRes.getResponse().getContentAsString()).contains(bkId);
    }
}
