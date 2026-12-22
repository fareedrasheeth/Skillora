package lk.skillora.support.ticket;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.hamcrest.Matchers.startsWith;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketAttachmentTest {
    private static final String ROOT = "/api/v1/support";
    private static final byte[] PNG = Base64.getDecoder().decode(
            "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=");
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());
    private final TicketRequester companyUser = new TicketRequester(UUID.randomUUID(), List.of("COMPANY"));
    private final MockMultipartFile image = new MockMultipartFile("file", "proof.png", "image/png", PNG);

    @Autowired
    private MockMvc mvc;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private JsonMapper json;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketLifecycleService lifecycle;
    @MockitoBean
    private JwtDecoder decoder;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;
    private UUID category;

    @BeforeEach
    void setUp() {
        for (TicketRequester actor : List.of(creator, officer, manager, companyUser)) {
            String token = actor.accountId().toString();
            when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                    .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(120)).build());
        }
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), category, manager.accountId(), category);
    }

    private UUID createTicket() {
        return intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Help", "Booking", category, null, List.of())).id();
    }

    private ResultActions upload(TicketRequester actor, UUID ticketId) throws Exception {
        String path = ticketId == null ? ROOT : ROOT + "/tickets/" + ticketId;
        return mvc.perform(multipart(path + "/attachments").file(image)
                .header("Authorization", "Bearer " + actor.accountId()));
    }

    private UUID receipt(ResultActions result) throws Exception {
        String body = result.andExpect(status().isCreated())
                .andExpect(jsonPath("$.fileName").value("proof.png"))
                .andExpect(jsonPath("$.size").value(PNG.length))
                .andExpect(jsonPath("$.contentType").value("image/png"))
                .andExpect(jsonPath("$.content").doesNotExist())
                .andReturn().getResponse().getContentAsString();
        return UUID.fromString(json.readTree(body).get("id").asString());
    }

    private ResultActions download(TicketRequester actor, UUID ticketId, UUID fileId) throws Exception {
        return mvc.perform(get(ROOT + "/tickets/{id}/attachments/{fileId}", ticketId, fileId)
                .header("Authorization", "Bearer " + actor.accountId()));
    }

    private ResultActions attach(TicketRequester actor, UUID ticketId, UUID fileId) throws Exception {
        return mvc.perform(post(ROOT + "/tickets/{id}/messages", ticketId)
                .header("Authorization", "Bearer " + actor.accountId())
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType("application/json")
                .content(json.writeValueAsString(Map.of("fileIds", List.of(fileId)))));
    }

    private ResultActions submit(TicketRequester actor, UUID companyId, UUID fileId) throws Exception {
        TicketCreate request = new TicketCreate("Booking", "Please check", category, companyId, List.of(fileId));
        return mvc.perform(post(ROOT + "/tickets").header("Authorization", "Bearer " + actor.accountId())
                .header("Idempotency-Key", UUID.randomUUID().toString()).contentType("application/json")
                .content(json.writeValueAsString(request)));
    }

    @Test
    void ticketAttachmentRequiresAnActualLinkAndCurrentAccess() throws Exception {
        UUID file = receipt(upload(creator, null));
        UUID other = createTicket();
        download(creator, other, file).andExpect(status().isNotFound());
        String response = submit(creator, null, file).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID ticket = UUID.fromString(json.readTree(response).get("id").asString());
        download(creator, ticket, file).andExpect(status().isOk())
                .andExpect(header().string("Content-Disposition", startsWith("attachment;")))
                .andExpect(header().string("Cache-Control", "no-store"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(content().contentType("application/octet-stream")).andExpect(content().bytes(PNG));
        download(creator, other, file).andExpect(status().isNotFound());
        download(officer, ticket, file).andExpect(status().isNotFound());
        assignments.assign(officer, ticket, new AssignmentUpdate(0L, null, null));
        download(officer, ticket, file).andExpect(status().isOk()).andExpect(content().bytes(PNG));
    }

    @Test
    void reassignmentRevokesEvenTheUploadersAccessAndKeepsPublishedEvidence() throws Exception {
        UUID ticket = createTicket();
        assignments.assign(officer, ticket, new AssignmentUpdate(0L, null, null));
        upload(manager, ticket).andExpect(status().isNotFound());
        UUID file = receipt(upload(officer, ticket));
        download(creator, ticket, file).andExpect(status().isNotFound());
        attach(creator, ticket, file).andExpect(status().isForbidden());
        attach(officer, ticket, file).andExpect(status().isCreated());
        download(creator, ticket, file).andExpect(status().isOk()).andExpect(content().bytes(PNG));
        download(manager, ticket, file).andExpect(status().isNotFound());
        assignments.assign(manager, ticket, new AssignmentUpdate(1L, manager.accountId(), "Shift change"));
        download(officer, ticket, file).andExpect(status().isNotFound());
        download(manager, ticket, file).andExpect(status().isOk()).andExpect(content().bytes(PNG));
    }

    @Test
    void rejectsFilesFromAnotherTicketOrPurpose() throws Exception {
        UUID ticket = createTicket();
        UUID file = receipt(upload(creator, ticket));
        UUID intakeFile = receipt(upload(creator, null));
        attach(creator, createTicket(), file).andExpect(status().isForbidden());
        attach(creator, ticket, intakeFile).andExpect(status().isForbidden());
        submit(creator, null, file).andExpect(status().isForbidden());
        attach(creator, ticket, file).andExpect(status().isCreated());
        download(creator, ticket, file).andExpect(status().isOk()).andExpect(content().bytes(PNG));
    }

    @Test
    void companyUploadsRequireMatchingContextAndLiveMembership() throws Exception {
        UUID company = UUID.randomUUID();
        UUID other = UUID.randomUUID();
        when(memberships.canRepresent(companyUser.accountId(), company)).thenReturn(true);
        when(memberships.canRepresent(companyUser.accountId(), other)).thenReturn(true);
        UUID file = receipt(mvc.perform(multipart(ROOT + "/attachments").file(image)
                .param("companyId", company.toString()).header("Authorization", "Bearer " + companyUser.accountId())));
        submit(companyUser, other, file).andExpect(status().isForbidden());
        String response = submit(companyUser, company, file).andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        UUID ticket = UUID.fromString(json.readTree(response).get("id").asString());
        download(companyUser, ticket, file).andExpect(status().isOk());
        when(memberships.canRepresent(companyUser.accountId(), company)).thenReturn(false);
        download(companyUser, ticket, file).andExpect(status().isNotFound());
        upload(companyUser, ticket).andExpect(status().isNotFound());
        mvc.perform(multipart(ROOT + "/attachments").file(image).param("companyId", company.toString())
                .header("Authorization", "Bearer " + companyUser.accountId())).andExpect(status().isForbidden());
    }

    @Test
    void resolvedTicketsRetainDownloadsButRejectNewUploads() throws Exception {
        UUID ticket = createTicket();
        UUID file = receipt(upload(creator, ticket));
        attach(creator, ticket, file).andExpect(status().isCreated());
        assignments.assign(officer, ticket, new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, ticket, new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
        lifecycle.transition(officer, ticket, new TicketTransition(TicketStatus.RESOLVED, 2L, null, "Fixed"));
        upload(creator, ticket).andExpect(status().isConflict());
        download(officer, ticket, file).andExpect(status().isOk());
    }

    @Test
    void requiresAuthenticationAndAuthority() throws Exception {
        mvc.perform(multipart(ROOT + "/attachments").file(image)).andExpect(status().isUnauthorized());
        mvc.perform(get(ROOT + "/tickets/{id}/attachments/{fileId}", UUID.randomUUID(), UUID.randomUUID()))
                .andExpect(status().isUnauthorized());
        upload(officer, null).andExpect(status().isForbidden());
    }

    @Test
    void invalidUploadsNeverReachStorage() throws Exception {
        String url = ROOT + "/attachments";
        String token = "Bearer " + creator.accountId();
        mvc.perform(multipart(url).header("Authorization", token)).andExpect(status().isBadRequest());
        for (var bad : List.of(
                new MockMultipartFile("file", "empty.png", "image/png", new byte[0]),
                new MockMultipartFile("file", "../proof.png", "image/png", PNG),
                new MockMultipartFile("file", "truncated.png", "image/png", java.util.Arrays.copyOf(PNG, 42)),
                new MockMultipartFile("file", "proof.png", "image/png", "not an image".getBytes()),
                new MockMultipartFile("file", "proof.png", "application/pdf", PNG),
                new MockMultipartFile("file", "proof.exe", "image/png", PNG))) {
            mvc.perform(multipart(url).file(bad).header("Authorization", token)).andExpect(status().isBadRequest());
        }
        var large = new MockMultipartFile("file", "large.png", "image/png", new byte[5 * 1024 * 1024 + 1]);
        mvc.perform(multipart(url).file(large).header("Authorization", token)).andExpect(status().is(413));
        assertThat(jdbc.queryForObject("SELECT COUNT(*) FROM support_file_asset WHERE uploader_account_id = ?",
                Long.class, creator.accountId())).isZero();
    }
}
