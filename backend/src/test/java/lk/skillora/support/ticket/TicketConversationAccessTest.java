package lk.skillora.support.ticket;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@TestPropertySource("/test-database.properties")
@Transactional
class TicketConversationAccessTest {
    private static final String PATH = "/api/v1/support/tickets/{id}/conversation";
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of(OFFICER));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), List.of(OFFICER));

    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private MockMvc mvc;
    @MockitoBean
    private JwtDecoder decoder;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketLifecycleService lifecycle;
    @Autowired
    private TicketQueryService queries;
    @Autowired
    private TicketMessageService messages;
    @MockitoBean
    private TicketIntakeAccess.CompanyMembership memberships;

    private UUID category;
    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = create(creator, null);
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), category, manager.accountId(), category);
    }

    private CreatedTicket create(TicketRequester actor, UUID company) {
        return intake.create(actor, UUID.randomUUID().toString(),
                new TicketCreate("Question", "Booking details", category, company, List.of()));
    }

    private void claimAndStart() {
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
    }

    private ResultActions conversation(TicketRequester actor, UUID id) throws Exception {
        String token = actor.accountId().toString();
        when(decoder.decode(token)).thenReturn(Jwt.withTokenValue(token).header("alg", "RS256")
                .subject(token).claim("roles", actor.roles()).expiresAt(Instant.now().plusSeconds(60)).build());
        return mvc.perform(get(PATH, id).header("Authorization", "Bearer " + token));
    }

    private UUID message(CreatedTicket target, int sequence, TicketRequester sender, String sentAt) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO message (id, conversation_id, message_sequence, sender_account_id, request_key, body, sent_at)
                VALUES (?, ?, ?, ?, ?, 'Private reply', ?)
                """, id, target.conversationId(), sequence, sender.accountId(),
                UUID.randomUUID().toString(), OffsetDateTime.parse(sentAt));
        return id;
    }

    @Test
    void markerCannotUseAMessageFromAnotherTicketEvenWhenBothAreAccessible() {
        claimAndStart();
        message(ticket, 1, officer, "2026-01-01T09:00:00Z");
        UUID otherMessage = message(create(creator, null), 1, creator, "2026-01-01T09:01:00Z");

        assertThatThrownBy(() -> messages.markRead(creator, ticket.id(), otherMessage))
                .isInstanceOfSatisfying(TicketIntakeException.class, error -> assertThat(error.code).isEqualTo("MESSAGE_NOT_FOUND"));
        assertThat(queries.conversation(creator, ticket.id()).unreadCount()).isOne();
    }

    @Test
    void emptyConversationHasNoLastMessageTime() throws Exception {
        conversation(creator, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ticket.conversationId().toString()))
                .andExpect(jsonPath("$.ticketId").value(ticket.id().toString()))
                .andExpect(jsonPath("$.unreadCount").value(0))
                .andExpect(jsonPath("$.lastMessageAt").doesNotHaveJsonPath());
    }

    @Test
    void eachParticipantSeesOnlyIncomingUnreadMessagesAndReadsDoNotAdvanceTheMarker() throws Exception {
        claimAndStart();
        message(ticket, 1, officer, "2026-01-01T09:00:00Z");
        message(ticket, 2, creator, "2026-01-01T09:01:00Z");
        message(ticket, 3, officer, "2026-01-01T09:02:00Z");
        message(ticket, 4, creator, "2026-01-01T09:03:00Z");
        jdbc.update("""
                UPDATE conversation_participant SET last_read_sequence = 1
                WHERE conversation_id = ? AND account_id = ?
                """, ticket.conversationId(), creator.accountId());

        conversation(creator, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1))
                .andExpect(jsonPath("$.lastMessageAt").value("2026-01-01T09:03:00Z"))
                .andExpect(jsonPath("$.messages").doesNotExist())
                .andExpect(jsonPath("$.body").doesNotExist())
                .andExpect(jsonPath("$.participants").doesNotExist());
        conversation(officer, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2))
                .andExpect(jsonPath("$.lastMessageAt").value("2026-01-01T09:03:00Z"));
        conversation(creator, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(1));
    }

    @Test
    void latestMessageFollowsSequenceAndStaysWithinTheTicket() throws Exception {
        claimAndStart();
        message(ticket, 1, officer, "2026-01-01T09:02:00Z");
        message(ticket, 2, officer, "2026-01-01T14:31:00+05:30");
        CreatedTicket second = create(creator, null);
        assignments.assign(officer, second.id(), new AssignmentUpdate(0L, null, null));
        message(second, 1, officer, "2026-01-01T10:00:00Z");

        conversation(creator, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(2))
                .andExpect(jsonPath("$.lastMessageAt").value("2026-01-01T09:01:00Z"));
        conversation(officer, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.unreadCount").value(0));
    }

    @Test
    void historyUsesSequenceWithinOneConversationEvenWhenTimestampsDisagree() {
        message(ticket, 1, creator, "2026-01-01T09:02:00Z");
        message(ticket, 2, creator, "2026-01-01T09:01:00Z");
        message(create(creator, null), 1, creator, "2026-01-01T09:00:00Z");

        var page = queries.messageHistory(creator, ticket.id(), 0, 2);
        assertThat(page.totalItems()).isEqualTo(2);
        assertThat(page.items()).extracting(MessageView::sequence).containsExactly(1L, 2L);
    }

    @Test
    void conversationRequiresAuthenticationAndHidesUnavailableTickets() throws Exception {
        mvc.perform(get(PATH, ticket.id())).andExpect(status().isUnauthorized());
        conversation(manager, ticket.id()).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TICKET_NOT_FOUND"));
        conversation(creator, UUID.randomUUID()).andExpect(status().isNotFound())
                .andExpect(jsonPath("$.code").value("TICKET_NOT_FOUND"));
    }

    @Test
    void transferRevokesMetadataAccessForThePreviousOfficer() throws Exception {
        claimAndStart();
        message(ticket, 1, creator, "2026-01-01T09:00:00Z");
        conversation(officer, ticket.id()).andExpect(status().isOk());
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(2L, manager.accountId(), "Shift change"));
        conversation(officer, ticket.id()).andExpect(status().isNotFound());
        conversation(manager, ticket.id()).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(ticket.conversationId().toString()))
                .andExpect(jsonPath("$.unreadCount").value(1));
    }

    private void assertHidden(TicketRequester actor, UUID id) {
        assertThatThrownBy(() -> queries.conversationTicket(actor, id))
                .isInstanceOfSatisfying(TicketIntakeException.class, error -> {
                    assertThat(error.status.value()).isEqualTo(404);
                    assertThat(error.code).isEqualTo("TICKET_NOT_FOUND");
                });
    }

    @Test
    void claimAndTransferMoveAccessWithoutRemovingTheCreator() {
        assertThat(queries.conversationTicket(creator, ticket.id()).getConversationId()).isEqualTo(ticket.conversationId());
        assertHidden(officer, ticket.id());
        claimAndStart();
        assertThat(queries.conversationTicket(officer, ticket.id()).getConversationId()).isEqualTo(ticket.conversationId());
        assertHidden(manager, ticket.id());

        assignments.assign(manager, ticket.id(), new AssignmentUpdate(2L, manager.accountId(), "Shift change"));
        // Even a stale participant row must not restore the former officer's access.
        jdbc.update("INSERT INTO conversation_participant (conversation_id, account_id) VALUES (?, ?)",
                ticket.conversationId(), officer.accountId());
        assertHidden(officer, ticket.id());
        assertThat(queries.conversationTicket(manager, ticket.id()).getConversationId()).isEqualTo(ticket.conversationId());
        assertThat(queries.conversationTicket(creator, ticket.id()).getConversationId()).isEqualTo(ticket.conversationId());
    }

    @Test
    void participantMustStillHaveTheCorrectRole() {
        claimAndStart();
        assertHidden(new TicketRequester(officer.accountId(), List.of("CUSTOMER")), ticket.id());
        assertHidden(new TicketRequester(creator.accountId(), List.of("ADMINISTRATOR")), ticket.id());
        assertHidden(creator, UUID.randomUUID());
    }

    @Test
    void companyMembershipIsCheckedOnEveryAccess() throws Exception {
        TicketRequester representative = new TicketRequester(UUID.randomUUID(), List.of("COMPANY"));
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(representative.accountId(), company)).thenReturn(true);
        CreatedTicket work = create(representative, company);
        assertThat(queries.conversationTicket(representative, work.id()).getConversationId()).isEqualTo(work.conversationId());
        conversation(representative, work.id()).andExpect(status().isOk());

        when(memberships.canRepresent(representative.accountId(), company)).thenReturn(false);
        assertHidden(representative, work.id());
        assertThatThrownBy(() -> queries.messageHistory(representative, work.id(), 0, 20))
                .isInstanceOfSatisfying(TicketIntakeException.class, error -> assertThat(error.status.value()).isEqualTo(404));
        conversation(representative, work.id()).andExpect(status().isNotFound());
    }

    @Test
    void nonSupportConversationIsHiddenEvenFromTheCreator() {
        jdbc.update("UPDATE conversation SET purpose = 'SERVICE' WHERE id = ?", ticket.conversationId());
        assertHidden(creator, ticket.id());
    }

    @Test
    void officerOutsideTheConversationCannotRequestInformation() {
        claimAndStart();
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ? AND account_id = ?",
                ticket.conversationId(), officer.accountId());

        assertThatThrownBy(() -> lifecycle.informationRequested(officer, ticket.id(), 2, "Which date?"))
                .isInstanceOfSatisfying(TicketIntakeException.class, error -> assertThat(error.status.value()).isEqualTo(404));
        assertThat(queries.detail(officer, ticket.id()).status()).isEqualTo(TicketStatus.IN_PROGRESS);
    }

    @Test
    void membershipInAnotherConversationCannotResumeThisTicket() {
        claimAndStart();
        lifecycle.informationRequested(officer, ticket.id(), 2, "Which date?");
        create(creator, null);
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ? AND account_id = ?",
                ticket.conversationId(), creator.accountId());

        assertThatThrownBy(() -> lifecycle.creatorReplied(creator, ticket.id(), 3))
                .isInstanceOfSatisfying(TicketIntakeException.class, error -> assertThat(error.status.value()).isEqualTo(404));
        TicketDetail unchanged = queries.detail(creator, ticket.id());
        assertThat(unchanged.status()).isEqualTo(TicketStatus.WAITING_FOR_USER);
        assertThat(unchanged.version()).isEqualTo(3);
    }
}
