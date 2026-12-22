package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class ConversationMessagePersistenceTest {
    private final TicketRequester creator = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER"));

    @Autowired
    private EntityManager entities;
    @Autowired
    private JdbcTemplate jdbc;
    @Autowired
    private TicketIntakeService intake;
    @Autowired
    private TicketAssignmentService assignments;

    private CreatedTicket ticket;

    @BeforeEach
    void setUp() {
        UUID category = jdbc.queryForObject("SELECT id FROM ticket_category WHERE name = 'Other'", UUID.class);
        ticket = intake.create(creator, UUID.randomUUID().toString(),
                new TicketCreate("Question", "Booking details", category, null, List.of()));
    }

    @Test
    void reassignmentPreservesTheMessageAndItsOrderedAttachments() {
        TicketRequester officer = new TicketRequester(UUID.randomUUID(), List.of("CUSTOMER_SUPPORT_OFFICER"));
        TicketRequester manager = new TicketRequester(UUID.randomUUID(), officer.roles());
        jdbc.update("""
                INSERT INTO support_queue_access (officer_account_id, category_id, can_manage_queue)
                VALUES (?, ?, FALSE), (?, ?, TRUE)
                """, officer.accountId(), ticket.categoryId(), manager.accountId(), ticket.categoryId());
        assignments.assign(officer, ticket.id(), new AssignmentUpdate(0L, null, null));

        List<UUID> files = List.of(UUID.randomUUID(), UUID.randomUUID());
        ConversationMessage message = new ConversationMessage(ticket.conversationId(), 1, officer.accountId(),
                "ask-date", " Which date? ", true, files);
        entities.persist(message);
        entities.flush();
        assignments.assign(manager, ticket.id(), new AssignmentUpdate(1L, manager.accountId(), "Shift change"));
        entities.clear();

        assertThat(participant(officer.accountId())).isNull();
        assertThat(participant(manager.accountId()).getLastReadSequence()).isZero();
        ConversationMessage saved = entities.find(ConversationMessage.class, message.getId());
        assertThat(saved.getConversationId()).isEqualTo(ticket.conversationId());
        assertThat(saved.getMessageSequence()).isOne();
        assertThat(saved.getSenderAccountId()).isEqualTo(officer.accountId());
        assertThat(saved.getRequestKey()).isEqualTo("ask-date");
        assertThat(saved.getBody()).isEqualTo("Which date?");
        assertThat(saved.isRequestAdditionalInfo()).isTrue();
        assertThat(saved.getSentAt()).isNotNull();
        assertThat(saved.getFileIds()).containsExactlyElementsOf(files);
    }

    private ConversationParticipant participant(UUID accountId) {
        return entities.find(ConversationParticipant.class,
                new ConversationParticipant.Id(ticket.conversationId(), accountId));
    }

    @Test
    void attachmentAloneIsValidForAnOrdinaryReply() {
        UUID file = UUID.randomUUID();
        ConversationMessage message = new ConversationMessage(ticket.conversationId(), 1, creator.accountId(),
                "reply", null, false, List.of(file));
        entities.persist(message);
        entities.flush();
        entities.clear();

        ConversationMessage saved = entities.find(ConversationMessage.class, message.getId());
        assertThat(saved.getBody()).isNull();
        assertThat(saved.getFileIds()).containsExactly(file);
        assertThat(participant(creator.accountId()).getLastReadSequence()).isZero();
    }

    @Test
    void rejectsEmptyMessagesAndInformationRequestsWithoutText() {
        assertThatThrownBy(() -> new ConversationMessage(ticket.conversationId(), 1, creator.accountId(),
                "empty", "  ", false, List.of())).isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> new ConversationMessage(ticket.conversationId(), 1, creator.accountId(),
                "request", null, true, List.of(UUID.randomUUID()))).isInstanceOf(IllegalArgumentException.class);
    }

    private UUID insert(UUID conversation, long sequence, UUID sender, String key) {
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO message (id, conversation_id, message_sequence, sender_account_id, request_key, body, sent_at)
                VALUES (?, ?, ?, ?, ?, 'Reply', CURRENT_TIMESTAMP)
                """, id, conversation, sequence, sender, key);
        return id;
    }

    @Test
    void sequenceIsUniqueWithinEachConversation() {
        UUID second = intake.create(creator, "another", new TicketCreate("Other", "Details",
                ticket.categoryId(), null, List.of())).conversationId();
        insert(ticket.conversationId(), 1, creator.accountId(), "first");
        insert(second, 1, creator.accountId(), "second");
        assertThatThrownBy(() -> insert(ticket.conversationId(), 1, creator.accountId(), "duplicate"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void onlyDifferentSendersCanReuseARequestKey() {
        insert(ticket.conversationId(), 1, creator.accountId(), "same");
        insert(ticket.conversationId(), 2, UUID.randomUUID(), "same");
        assertThatThrownBy(() -> insert(ticket.conversationId(), 3, creator.accountId(), "same"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsAnUnknownConversation() {
        assertThatThrownBy(() -> insert(UUID.randomUUID(), 1, creator.accountId(), "orphan"))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsDuplicateFileLinks() {
        UUID message = insert(ticket.conversationId(), 1, creator.accountId(), "with-file");
        UUID file = UUID.randomUUID();
        String sql = "INSERT INTO message_attachment (message_id, file_id, file_position) VALUES (?, ?, ?)";
        jdbc.update(sql, message, file, 0);
        assertThatThrownBy(() -> jdbc.update(sql, message, file, 1))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsNegativeReadPositions() {
        assertThatThrownBy(() -> jdbc.update("""
                UPDATE conversation_participant SET last_read_sequence = -1 WHERE conversation_id = ?
                """, ticket.conversationId())).isInstanceOf(DataIntegrityViolationException.class);
    }
}
