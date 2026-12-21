package lk.skillora.support.ticket;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TicketDetail(
        UUID id, UUID creatorId, UUID companyId, UUID categoryId, UUID conversationId, UUID assigneeId,
        String subject, String description, List<UUID> fileIds,
        TicketStatus status, TicketPriority priority, long version,
        Instant createdAt, Instant updatedAt, List<StatusChange> statusHistory, String resolution)
        implements TicketUpdateResult {

    public record StatusChange(TicketStatus status, Instant occurredAt) {
    }

    static TicketDetail from(SupportTicket ticket, List<UUID> files, List<StatusChange> history) {
        return new TicketDetail(ticket.getId(), ticket.getCreatorAccountId(), ticket.getCreatorCompanyId(),
                ticket.getCategory().getId(), ticket.getConversationId(), ticket.getAssignedOfficerId(),
                ticket.getSubject(), ticket.getDescription(), files, ticket.getStatus(), ticket.getPriority(),
                ticket.getVersion(), ticket.getCreatedAt(), ticket.getUpdatedAt(), history, ticket.getResolutionSummary());
    }
}
