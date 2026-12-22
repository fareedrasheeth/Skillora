package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.UUID;

@Service
class TicketIntakeService {
    private final EntityManager entities;
    private final JdbcTemplate jdbc;
    private final JsonMapper json;
    private final TicketIntakeAccess access;
    private final TicketNotifications notifications;

    TicketIntakeService(EntityManager entities, JdbcTemplate jdbc, JsonMapper json, TicketIntakeAccess access,
                        TicketNotifications notifications) {
        this.entities = entities;
        this.jdbc = jdbc;
        this.json = json;
        this.access = access;
        this.notifications = notifications;
    }

    record Category(UUID id, String name) {
    }

    List<Category> activeCategories() {
        return jdbc.query("SELECT id, name FROM ticket_category WHERE active ORDER BY name, id",
                (row, index) -> new Category(row.getObject("id", UUID.class), row.getString("name")));
    }

    @Transactional
    public CreatedTicket create(TicketRequester actor, String key, TicketCreate request) {
        // A retry must still be authorised before it can read the original response.
        access.check(actor, request);
        UUID creator = actor.accountId();
        int reserved = jdbc.update("""
                INSERT INTO ticket_creation_request (account_id, request_key)
                VALUES (?, ?) ON CONFLICT DO NOTHING
                """, creator, key);
        if (reserved == 0) {
            return replay(creator, key, request);
        }

        TicketCategory category = entities.find(TicketCategory.class, request.categoryId(), LockModeType.PESSIMISTIC_READ);
        if (category == null || !category.isActive()) {
            throw TicketIntakeException.invalid("categoryId", "Choose an active ticket category.");
        }

        UUID conversationId = startConversation(creator);
        SupportTicket ticket = new SupportTicket(creator, request.companyId(), category, conversationId,
                request.subject(), request.description());
        entities.persist(ticket);
        SupportTicketEvent creation = new SupportTicketEvent(ticket, 1, creator, UUID.randomUUID(),
                SupportTicketEvent.Kind.CREATED, null, ticket.getStatus().name(), null);
        entities.persist(creation);
        // Flush the ticket before JDBC inserts that reference its primary key.
        entities.flush();
        notifications.ticketChanged(creation);
        for (UUID fileId : request.fileIds()) {
            jdbc.update("INSERT INTO support_ticket_attachment (ticket_id, file_id) VALUES (?, ?)",
                    ticket.getId(), fileId);
        }

        CreatedTicket result = CreatedTicket.from(ticket, creation, request.fileIds());
        jdbc.update("""
                UPDATE ticket_creation_request SET response_body = ?
                WHERE account_id = ? AND request_key = ?
                """, json.writeValueAsString(result), creator, key);
        return result;
    }

    private UUID startConversation(UUID creator) {
        UUID id = UUID.randomUUID();
        jdbc.update("INSERT INTO conversation (id, purpose) VALUES (?, 'SUPPORT')", id);
        jdbc.update("INSERT INTO conversation_participant (conversation_id, account_id) VALUES (?, ?)", id, creator);
        return id;
    }

    private CreatedTicket replay(UUID creator, String key, TicketCreate request) {
        String body = jdbc.queryForObject("""
                SELECT response_body FROM ticket_creation_request WHERE account_id = ? AND request_key = ?
                """, String.class, creator, key);
        CreatedTicket previous = json.readValue(body, CreatedTicket.class);
        if (!previous.matches(request)) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT",
                    "This key was used for a different ticket request.");
        }
        return previous;
    }
}
