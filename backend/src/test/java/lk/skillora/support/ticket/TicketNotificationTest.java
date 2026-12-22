package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoSpyBean;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CyclicBarrier;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.doAnswer;

@SpringBootTest
@TestPropertySource("/test-database.properties")
class TicketNotificationTest {
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));
    private final TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
    private final TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());

    @Autowired
    private EntityManager entities;
    @Autowired
    private TicketNotificationService service;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;
    @Autowired
    private TicketLifecycleService lifecycle;
    @Autowired
    private TicketMessageService messages;
    @Autowired
    private TicketNotifications notifications;
    @Autowired
    private TicketRepository tickets;
    @Autowired
    private TicketNotificationWorker worker;
    @Autowired
    private TransactionTemplate transactions;
    @MockitoSpyBean
    private TicketNotificationInbox inbox;

    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        jdbc.update("INSERT INTO support_queue_access (officer_account_id, category_id) VALUES (?, ?)",
                officer.accountId(), category);
        ticket = intake.create(creator, "create", new TicketCreate("Question", "Private", category, null, List.of()));
    }

    @AfterEach
    void cleanUp() {
        jdbc.update("DELETE FROM message WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM support_ticket_event WHERE ticket_id = ?", ticket.id());
        jdbc.update("DELETE FROM support_ticket WHERE id = ?", ticket.id());
        jdbc.update("DELETE FROM conversation_participant WHERE conversation_id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM conversation WHERE id = ?", ticket.conversationId());
        jdbc.update("DELETE FROM ticket_creation_request WHERE account_id = ?", creator.accountId());
        jdbc.update("DELETE FROM support_queue_access WHERE officer_account_id IN (?, ?)",
                officer.accountId(), manager.accountId());
    }

    private void claim() {
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));
    }

    private void start() {
        claim();
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.IN_PROGRESS, 1L, null, null));
    }

    private List<String> delivered(TicketRequester recipient) {
        return jdbc.queryForList("""
                SELECT kind FROM support_notification WHERE ticket_id = ? AND recipient_account_id = ?
                """, String.class, ticket.id(), recipient.accountId());
    }

    private int pending() {
        return jdbc.queryForObject("SELECT COUNT(*) FROM support_notification_outbox WHERE ticket_id = ?",
                Integer.class, ticket.id());
    }

    private UUID notificationId(TicketRequester actor, String kind) {
        return jdbc.queryForObject("""
                SELECT id FROM support_notification WHERE ticket_id = ? AND recipient_account_id = ? AND kind = ?
                """, UUID.class, ticket.id(), actor.accountId(), kind);
    }

    private void transfer() {
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                SELECT ?, category_id, TRUE FROM support_ticket WHERE id = ?
                """, manager.accountId(), ticket.id());
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(1L, manager.accountId(), "Handoff"));
    }

    private void replay(UUID messageId, UUID deadlineId) {
        transactions.executeWithoutResult(status -> {
            var current = tickets.findById(ticket.id()).orElseThrow();
            entities.createQuery("SELECT e FROM SupportTicketEvent e WHERE e.ticket.id = :id", SupportTicketEvent.class)
                    .setParameter("id", ticket.id()).getResultList().forEach(notifications::ticketChanged);
            notifications.messageCreated(current, messageId, creator.accountId());
            notifications.overdue(current, deadlineId);
        });
    }

    @Test
    void replayBeforeAndAfterDeliveryPreservesOriginalRecipientsAndReadState() {
        start();
        UUID deadline = UUID.randomUUID();
        UUID message = messages.send(creator, ticket.id(), "answer",
                new SupportMessageCreate("Monday", List.of(), false)).id();
        transactions.executeWithoutResult(status ->
                notifications.overdue(tickets.findById(ticket.id()).orElseThrow(), deadline));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.RESOLVED, 2L, null, "Fixed"));

        int count = pending();
        replay(message, deadline);
        assertThat(pending()).isEqualTo(count);
        worker.deliverPending();
        UUID id = notificationId(creator, "RESOLVED");
        service.markRead(creator, id);
        replay(message, deadline);
        assertThat(pending()).isZero();
        assertThat(service.get(creator, id).read()).isTrue();
        assertThat(delivered(creator)).containsExactlyInAnyOrder("CREATED", "ASSIGNED", "STATUS_CHANGED",
                "RESOLVED", "FEEDBACK_REQUESTED");
        assertThat(delivered(officer)).containsExactlyInAnyOrder("ASSIGNED", "MESSAGE", "OVERDUE");
    }

    @Test
    void reassignmentDropsQueuedDeliveriesAndReplayCannotRedirectThem() {
        claim();
        UUID message = messages.send(creator, ticket.id(), "hello",
                new SupportMessageCreate("Hello", List.of(), false)).id();
        UUID deadline = UUID.randomUUID();
        transactions.executeWithoutResult(status ->
                notifications.overdue(tickets.findById(ticket.id()).orElseThrow(), deadline));
        transfer();
        worker.deliverPending();
        assertThat(pending()).isZero();
        assertThat(delivered(officer)).isEmpty();
        assertThat(delivered(manager)).containsExactly("ASSIGNED");
        replay(message, deadline);
        assertThat(pending()).isZero();
    }

    @Test
    void concurrentDeadlineReplaysQueueOneAlertPerMissedTarget() throws Exception {
        claim();
        worker.deliverPending();
        UUID deadline = UUID.randomUUID();
        var gate = new CyclicBarrier(2);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var calls = List.of(deadline, deadline).stream().map(id -> pool.submit(() -> {
                gate.await(5, TimeUnit.SECONDS);
                transactions.executeWithoutResult(status ->
                        notifications.overdue(tickets.findById(ticket.id()).orElseThrow(), id));
                return null;
            })).toList();
            for (var call : calls) {
                call.get(10, TimeUnit.SECONDS);
            }
        }
        assertThat(pending()).isOne();
        transactions.executeWithoutResult(status ->
                notifications.overdue(tickets.findById(ticket.id()).orElseThrow(), UUID.randomUUID()));
        worker.deliverPending();
        assertThat(delivered(officer)).containsExactlyInAnyOrder("ASSIGNED", "OVERDUE", "OVERDUE");
    }

    @Test
    void deliversTicketAndMessageEventsToTheirIntendedInboxes() {
        start();
        var question = new SupportMessageCreate("Which date?", List.of(), true);
        messages.send(officer, ticket.id(), "question", question);
        messages.send(officer, ticket.id(), "question", question);
        messages.send(creator, ticket.id(), "answer", new SupportMessageCreate("Monday", List.of(), false));
        messages.send(officer, ticket.id(), "thanks", new SupportMessageCreate("Thanks", List.of(), false));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.RESOLVED, 4L, null, "Fixed"));
        lifecycle.transition(officer, ticket.id(), new TicketTransition(TicketStatus.CLOSED, 5L, null, null));

        assertThat(delivered(creator)).isEmpty();
        worker.deliverPending();
        assertThat(pending()).isZero();
        assertThat(delivered(creator)).containsExactlyInAnyOrder("CREATED", "ASSIGNED", "STATUS_CHANGED",
                "INFORMATION_REQUESTED", "MESSAGE", "RESOLVED", "FEEDBACK_REQUESTED", "CLOSED");
        assertThat(delivered(officer)).containsExactlyInAnyOrder("ASSIGNED", "MESSAGE");
    }

    @Test
    void referralAndMissedDeadlineUseSeparateDurableEvents() {
        start();
        transactions.executeWithoutResult(status -> {
            notifications.overdue(tickets.findById(ticket.id()).orElseThrow(), UUID.randomUUID());
            lifecycle.referralCreated(officer, ticket.id(), 2L, "Private reason");
        });
        worker.deliverPending();
        assertThat(delivered(creator)).contains("REFERRED");
        assertThat(delivered(officer)).contains("OVERDUE");
    }

    @Test
    void rollbackRemovesBothTheMessageAndItsPendingDelivery() {
        claim();
        worker.deliverPending();
        transactions.executeWithoutResult(status -> {
            messages.send(creator, ticket.id(), "retry", new SupportMessageCreate("Private reply", List.of(), false));
            assertThat(pending()).isOne();
            status.setRollbackOnly();
        });
        assertThat(pending()).isZero();
        worker.deliverPending();
        assertThat(delivered(officer)).containsExactly("ASSIGNED");
    }

    @Test
    void failedInboxWriteRollsBackAndRetriesWithoutBlockingOtherItems() {
        UUID id = jdbc.queryForObject("SELECT id FROM support_notification_outbox WHERE ticket_id = ?",
                UUID.class, ticket.id());
        claim();
        doAnswer(call -> {
            call.callRealMethod();
            throw new IllegalStateException("Simulated failure after insertion");
        }).doCallRealMethod().when(inbox).deliver(id);

        worker.deliverPending();
        assertThat(delivered(creator)).containsExactly("ASSIGNED");
        assertThat(delivered(officer)).containsExactly("ASSIGNED");
        assertThat(pending()).isOne();
        assertThat(jdbc.queryForObject("""
                SELECT attempts FROM support_notification_outbox WHERE id = ? AND available_at > CURRENT_TIMESTAMP
                """, Integer.class, id)).isOne();
        jdbc.update("UPDATE support_notification_outbox SET available_at = CURRENT_TIMESTAMP WHERE id = ?", id);
        worker.deliverPending();
        assertThat(pending()).isZero();
        assertThat(delivered(creator)).containsExactlyInAnyOrder("CREATED", "ASSIGNED");
    }

    @Test
    void concurrentWorkersLeaveOneInboxRecordPerDelivery() throws Exception {
        start();
        var gate = new CyclicBarrier(2);
        try (var pool = Executors.newVirtualThreadPerTaskExecutor()) {
            var first = pool.submit(() -> {
                gate.await(5, TimeUnit.SECONDS);
                worker.deliverPending();
                return null;
            });
            gate.await(5, TimeUnit.SECONDS);
            worker.deliverPending();
            first.get(10, TimeUnit.SECONDS);
        }
        assertThat(pending()).isZero();
        assertThat(delivered(creator)).containsExactlyInAnyOrder("CREATED", "ASSIGNED", "STATUS_CHANGED");
        assertThat(delivered(officer)).containsExactly("ASSIGNED");
    }
}
