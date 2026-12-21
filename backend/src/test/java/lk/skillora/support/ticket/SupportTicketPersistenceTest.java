package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.TestPropertySource;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@SpringBootTest
@TestPropertySource("/test-database.properties")
@Transactional
class SupportTicketPersistenceTest {

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbc;

    private TicketCategory category;
    private SupportTicket ticket;

    @BeforeEach
    void saveTicket() {
        category = new TicketCategory("Booking");
        ticket = new SupportTicket(UUID.randomUUID(), null, category, UUID.randomUUID(),
                "Missing appointment", "My appointment is missing from the calendar.");
        jdbc.update("INSERT INTO conversation (id, purpose) VALUES (?, 'SUPPORT')", ticket.getConversationId());
        entityManager.persist(category);
        entityManager.persist(ticket);
        entityManager.flush();
    }

    @Test
    void loadsTicketAndCreationEventAfterCategoryDeactivation() {
        SupportTicketEvent event = new SupportTicketEvent(ticket, 1, ticket.getCreatorAccountId(),
                UUID.randomUUID(), SupportTicketEvent.Kind.CREATED, null, ticket.getStatus().name(), null);
        entityManager.persist(event);
        category.deactivate();
        entityManager.flush();
        entityManager.clear();

        SupportTicketEvent savedEvent = entityManager.find(SupportTicketEvent.class, event.getId());
        SupportTicket savedTicket = savedEvent.getTicket();
        assertThat(savedTicket.getId()).isEqualTo(ticket.getId());
        assertThat(savedTicket.getCategory().isActive()).isFalse();
        assertThat(savedTicket.getStatus()).isEqualTo(TicketStatus.OPEN);
        assertThat(savedTicket.getPriority()).isEqualTo(TicketPriority.MEDIUM);
        assertThat(savedTicket.getAssignedOfficerId()).isNull();
        assertThat(savedTicket.getVersion()).isZero();
        assertThat(savedTicket.getCreatedAt()).isNotNull();
        assertThat(savedTicket.getUpdatedAt()).isNotNull();
        assertThat(savedEvent.getKind()).isEqualTo(SupportTicketEvent.Kind.CREATED);
        assertThat(savedEvent.getActorAccountId()).isEqualTo(savedTicket.getCreatorAccountId());
        assertThat(savedEvent.getTicketVersion()).isEqualTo(savedTicket.getVersion());
        assertThat(savedEvent.getOccurredAt()).isNotNull();
    }

    @Test
    void rejectsDuplicateCategoryNamesIgnoringCaseAndSurroundingSpaces() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO ticket_category (id, name, normalized_name, created_at, updated_at)
                VALUES (?, ' booking ', 'booking', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, UUID.randomUUID())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void rejectsAnUnknownCategory() {
        assertThatThrownBy(() -> jdbc.update("UPDATE support_ticket SET category_id = ? WHERE id = ?",
                UUID.randomUUID(), ticket.getId())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void preventsTwoTicketsSharingAConversation() {
        assertThatThrownBy(() -> jdbc.update("""
                INSERT INTO support_ticket (id, creator_account_id, category_id, conversation_id,
                                            subject, description, created_at, updated_at)
                VALUES (?, ?, ?, ?, 'New issue', 'More details', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
                """, UUID.randomUUID(), ticket.getCreatorAccountId(), category.getId(), ticket.getConversationId()))
                .isInstanceOf(DataIntegrityViolationException.class);
    }

    @ParameterizedTest
    @ValueSource(strings = {"RESOLVED", "CLOSED"})
    void requiresResolutionSummary(String status) {
        assertThatThrownBy(() -> jdbc.update("UPDATE support_ticket SET status = ? WHERE id = ?",
                status, ticket.getId())).isInstanceOf(DataIntegrityViolationException.class);
    }

    @Test
    void preventsDuplicateEventSequenceForOneTicket() {
        String insert = """
                INSERT INTO support_ticket_event (id, ticket_id, actor_account_id, request_id,
                                                  ticket_version, event_sequence, kind, occurred_at)
                VALUES (?, ?, ?, ?, 0, 1, 'CREATED', CURRENT_TIMESTAMP)
                """;
        jdbc.update(insert, UUID.randomUUID(), ticket.getId(), ticket.getCreatorAccountId(), UUID.randomUUID());
        assertThatThrownBy(() -> jdbc.update(insert, UUID.randomUUID(), ticket.getId(),
                ticket.getCreatorAccountId(), UUID.randomUUID())).isInstanceOf(DataIntegrityViolationException.class);
    }
}
