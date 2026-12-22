package lk.skillora.support.ticket;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class TicketConversationAccessTest {
    private static final String OFFICER = "CUSTOMER_SUPPORT_OFFICER";
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of(OFFICER));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), List.of(OFFICER));

    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketLifecycleService lifecycle;
    @Autowired
    private TicketQueryService queries;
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
    void companyMembershipIsCheckedOnEveryAccess() {
        TicketRequester representative = new TicketRequester(UUID.randomUUID(), List.of("COMPANY"));
        UUID company = UUID.randomUUID();
        when(memberships.canRepresent(representative.accountId(), company)).thenReturn(true);
        CreatedTicket work = create(representative, company);
        assertThat(queries.conversationTicket(representative, work.id()).getConversationId()).isEqualTo(work.conversationId());

        when(memberships.canRepresent(representative.accountId(), company)).thenReturn(false);
        assertHidden(representative, work.id());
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
