package lk.skillora.support.ticket;

import jakarta.persistence.EntityManager;
import jakarta.persistence.LockModeType;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.Objects;
import java.util.UUID;

@Service
class TicketMessageService {
    private final TicketQueryService queries;
    private final TicketIntakeAccess access;
    private final TicketLifecycleService lifecycle;
    private final EntityManager entities;
    private final JdbcTemplate jdbc;
    private final ApplicationEventPublisher events;
    private final TicketNotifications notifications;

    TicketMessageService(TicketQueryService queries, TicketIntakeAccess access, TicketLifecycleService lifecycle,
                         EntityManager entities, JdbcTemplate jdbc, ApplicationEventPublisher events,
                         TicketNotifications notifications) {
        this.queries = queries;
        this.access = access;
        this.lifecycle = lifecycle;
        this.entities = entities;
        this.jdbc = jdbc;
        this.events = events;
        this.notifications = notifications;
    }

    @Transactional
    public void markRead(TicketRequester actor, UUID ticketId, UUID throughMessageId) {
        UUID conversationId = queries.conversationTicket(actor, ticketId).getConversationId();
        // Compare in the update so a delayed request from another device cannot move the marker back.
        int matched = jdbc.update("""
                UPDATE conversation_participant p
                SET last_read_sequence = GREATEST(p.last_read_sequence, m.message_sequence)
                FROM message m
                WHERE p.conversation_id = ? AND p.account_id = ?
                  AND m.conversation_id = p.conversation_id AND m.id = ?
                """, conversationId, actor.accountId(), throughMessageId);
        if (matched == 0) {
            throw new TicketIntakeException(HttpStatus.NOT_FOUND, "MESSAGE_NOT_FOUND", "Message not found.");
        }
    }

    @Transactional
    public MessageView send(TicketRequester actor, UUID ticketId, String key, SupportMessageCreate request) {
        request.validateContent();
        // Serialize sequence allocation with other sends, reassignment and ticket closure.
        if (entities.find(SupportTicket.class, ticketId, LockModeType.PESSIMISTIC_WRITE) == null) {
            throw TicketIntakeException.notFound();
        }
        SupportTicket ticket = queries.conversationTicket(actor, ticketId);
        access.checkAttachments(actor, ticket.getCreatorCompanyId(), ticketId, request.fileIds());

        UUID conversationId = ticket.getConversationId();
        long sequence = jdbc.queryForObject("""
                SELECT COALESCE(MAX(message_sequence), 0) + 1 FROM message WHERE conversation_id = ?
                """, Long.class, conversationId);
        UUID id = UUID.randomUUID();
        int inserted = jdbc.update("""
                INSERT INTO message (id, conversation_id, message_sequence, sender_account_id, request_key,
                                     body, request_additional_info, sent_at)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                """, id, conversationId, sequence, actor.accountId(), key, request.body(),
                request.requestAdditionalInfo(), OffsetDateTime.now(ZoneOffset.UTC));
        if (inserted == 0) {
            return replay(conversationId, actor.accountId(), key, request);
        }

        // Only a new message can change state. A rejected action rolls back the insert.
        if (ticket.getStatus() == TicketStatus.RESOLVED || ticket.getStatus() == TicketStatus.CLOSED) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "INVALID_TICKET_STATE",
                    "Reopen the ticket before sending a message.");
        }
        if (request.requestAdditionalInfo()) {
            lifecycle.informationRequested(actor, ticketId, ticket.getVersion(), request.body());
        } else if (actor.accountId().equals(ticket.getCreatorAccountId())
                && ticket.getStatus() == TicketStatus.WAITING_FOR_USER) {
            lifecycle.creatorReplied(actor, ticketId, ticket.getVersion());
        }

        for (int position = 0; position < request.fileIds().size(); position++) {
            jdbc.update("INSERT INTO message_attachment (message_id, file_id, file_position) VALUES (?, ?, ?)",
                    id, request.fileIds().get(position), position);
        }
        // Information requests already produce a dedicated notification through the status change.
        if (!request.requestAdditionalInfo()) {
            notifications.messageCreated(ticket, id, actor.accountId());
        }
        events.publishEvent(new MessageCreated(UUID.randomUUID(), ticketId, id));
        return MessageView.from(entities.find(ConversationMessage.class, id));
    }

    record MessageCreated(UUID eventId, UUID ticketId, UUID messageId) {
    }

    private MessageView replay(UUID conversationId, UUID sender, String key, SupportMessageCreate request) {
        ConversationMessage previous = entities.createQuery("""
                SELECT m FROM ConversationMessage m
                WHERE m.senderAccountId = :sender AND m.requestKey = :key
                """, ConversationMessage.class)
                .setParameter("sender", sender).setParameter("key", key).getSingleResult();
        if (!previous.getConversationId().equals(conversationId)
                || !Objects.equals(previous.getBody(), request.body())
                || !previous.getFileIds().equals(request.fileIds())
                || previous.isRequestAdditionalInfo() != request.requestAdditionalInfo()) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "IDEMPOTENCY_CONFLICT",
                    "This key was used for a different message.");
        }
        return MessageView.from(previous);
    }
}
