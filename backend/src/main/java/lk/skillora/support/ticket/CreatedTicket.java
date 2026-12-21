package lk.skillora.support.ticket;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/** Creation snapshot returned on retries even after the ticket has changed. */
public record CreatedTicket(
        UUID id, UUID creatorId, UUID companyId, UUID categoryId, UUID conversationId,
        String subject, String description, List<UUID> fileIds,
        TicketStatus status, TicketPriority priority, long version,
        Instant createdAt, Instant updatedAt, List<StatusChange> statusHistory) {

    public record StatusChange(TicketStatus status, Instant occurredAt) {
    }

    static CreatedTicket from(SupportTicket ticket, SupportTicketEvent creation, List<UUID> fileIds) {
        return new CreatedTicket(ticket.getId(), ticket.getCreatorAccountId(), ticket.getCreatorCompanyId(),
                ticket.getCategory().getId(), ticket.getConversationId(), ticket.getSubject(),
                ticket.getDescription(), List.copyOf(fileIds), ticket.getStatus(), ticket.getPriority(),
                ticket.getVersion(), ticket.getCreatedAt(), ticket.getUpdatedAt(),
                List.of(new StatusChange(ticket.getStatus(), creation.getOccurredAt())));
    }

    boolean matches(TicketCreate request) {
        return new TicketCreate(subject, description, categoryId, companyId, fileIds).equals(request);
    }
}
