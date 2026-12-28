package com.skillora;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.career.VacancyApplicationRepository;
import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.AccountStatus;
import com.skillora.identity.security.JwtService;
import com.skillora.identity.security.Roles;
import com.skillora.professional.QuotationRepository;
import com.skillora.professional.ScheduleEvent;
import com.skillora.professional.ScheduleEventRepository;
import com.skillora.professional.ServiceRequest;
import com.skillora.professional.ServiceRequestRepository;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ConcurrencyAndIdempotencyIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper mapper;
    @Autowired AccountRepository accounts;
    @Autowired PasswordEncoder encoder;
    @Autowired JwtService jwt;
    @Autowired ScheduleEventRepository scheduleEvents;
    @Autowired com.skillora.professional.ScheduleService scheduleService;
    @Autowired ServiceRequestRepository serviceRequests;
    @Autowired QuotationRepository quotations;
    @Autowired VacancyApplicationRepository applications;

    private record Pro(UUID id, String token) {}

    private Pro createActivePro() {
        Account a = new Account("conc-" + UUID.randomUUID().toString().substring(0, 8) + "@example.com",
                "Concurrent Pro", encoder.encode("StrongPass123!"), Instant.now());
        a.setStatus(AccountStatus.ACTIVE);
        a.setEmailVerified(true);
        a.getRoles().add(Roles.PROFESSIONAL);
        accounts.saveAndFlush(a);
        return new Pro(a.getId(), jwt.issue(a).token());
    }

    @Test
    void simultaneousOverlappingBookingConfirmationsAllowOnlyOneWinner() throws Exception {
        Pro pro = createActivePro();
        scheduleService.getOrCreateAvailability(pro.id());
        String b1 = "BK-C1-" + UUID.randomUUID().toString().substring(0, 6);
        String b2 = "BK-C2-" + UUID.randomUUID().toString().substring(0, 6);
        scheduleEvents.saveAndFlush(new ScheduleEvent(b1, pro.id(), "BOOKING", "wed", "16",
                "10:00", "11:30", 600, 690, "AC repair 1", "Customer 1", "Nugegoda",
                "First", "REQUESTED", null, Instant.now()));
        scheduleEvents.saveAndFlush(new ScheduleEvent(b2, pro.id(), "BOOKING", "wed", "16",
                "11:00", "12:00", 660, 720, "AC repair 2", "Customer 2", "Nugegoda",
                "Overlaps first", "REQUESTED", null, Instant.now()));

        ExecutorService pool = Executors.newFixedThreadPool(2);
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        try {
            Future<Integer> f1 = pool.submit(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return mvc.perform(post("/api/v1/bookings/" + b1 + "/confirm")
                                .header("Authorization", "Bearer " + pro.token()))
                        .andReturn().getResponse().getStatus();
            });
            Future<Integer> f2 = pool.submit(() -> {
                ready.countDown();
                start.await(5, TimeUnit.SECONDS);
                return mvc.perform(post("/api/v1/bookings/" + b2 + "/confirm")
                                .header("Authorization", "Bearer " + pro.token()))
                        .andReturn().getResponse().getStatus();
            });
            assertThat(ready.await(5, TimeUnit.SECONDS)).isTrue();
            start.countDown();
            List<Integer> statuses = List.of(f1.get(15, TimeUnit.SECONDS), f2.get(15, TimeUnit.SECONDS));
            assertThat(statuses).containsExactlyInAnyOrder(200, 409);
        } finally {
            pool.shutdownNow();
        }
    }

    @Test
    void idempotentQuoteAndVacancyApplicationRetriesReturnOriginalResult() throws Exception {
        Pro pro = createActivePro();
        String srId = "SR-IDEM-" + UUID.randomUUID().toString().substring(0, 6);
        serviceRequests.saveAndFlush(new ServiceRequest(srId, pro.id(), "air-conditioning", "Customer",
                "Colombo", 1.5, "Thu 17 Dec", "Morning", "Repair", "Needs repair",
                "New", null, null, Instant.now()));

        String quoteKey = "quote-idem-" + UUID.randomUUID();
        String quoteBody = mapper.writeValueAsString(Map.of(
                "items", List.of(Map.of("description", "Service", "amount", 2500)),
                "total", 2500,
                "warranty", "14 days"));
        var q1 = mvc.perform(post("/api/v1/service-requests/" + srId + "/quotes")
                        .header("Authorization", "Bearer " + pro.token())
                        .header("Idempotency-Key", quoteKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody))
                .andExpect(status().isCreated())
                .andReturn();
        var q2 = mvc.perform(post("/api/v1/service-requests/" + srId + "/quotes")
                        .header("Authorization", "Bearer " + pro.token())
                        .header("Idempotency-Key", quoteKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(quoteBody))
                .andExpect(status().isCreated())
                .andReturn();
        assertThat(mapper.readTree(q2.getResponse().getContentAsString()).get("id").asText())
                .isEqualTo(mapper.readTree(q1.getResponse().getContentAsString()).get("id").asText());
        assertThat(quotations.countByServiceRequestIdAndProfessionalAccountId(srId, pro.id())).isEqualTo(1);

        // Reuse same key with different payload -> 409 IDEMPOTENCY_KEY_REUSED
        mvc.perform(post("/api/v1/service-requests/" + srId + "/quotes")
                        .header("Authorization", "Bearer " + pro.token())
                        .header("Idempotency-Key", quoteKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(mapper.writeValueAsString(Map.of(
                                "items", List.of(Map.of("description", "Service", "amount", 9999)),
                                "total", 9999,
                                "warranty", "14 days"))))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.code").value("IDEMPOTENCY_KEY_REUSED"));

        // Vacancy application idempotency replay
        String appKey = "apply-idem-" + UUID.randomUUID();
        String appBody = mapper.writeValueAsString(Map.of(
                "motivation", "Six years installing and maintaining split AC systems."));
        var a1 = mvc.perform(post("/api/v1/vacancies/VAC-204/applications")
                        .header("Authorization", "Bearer " + pro.token())
                        .header("Idempotency-Key", appKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(appBody))
                .andExpect(status().isCreated())
                .andReturn();
        var a2 = mvc.perform(post("/api/v1/vacancies/VAC-204/applications")
                        .header("Authorization", "Bearer " + pro.token())
                        .header("Idempotency-Key", appKey)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(appBody))
                .andExpect(status().isCreated())
                .andReturn();
        assertThat(mapper.readTree(a2.getResponse().getContentAsString()).get("id").asText())
                .isEqualTo(mapper.readTree(a1.getResponse().getContentAsString()).get("id").asText());
        assertThat(applications.existsByVacancyIdAndProfessionalAccountId("VAC-204", pro.id())).isTrue();
    }
}
