package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record TicketDetail(
        UUID id, UUID creatorId, UUID companyId, UUID categoryId, UUID conversationId, UUID assigneeId,
        String subject, String description, List<UUID> fileIds,
        TicketStatus status, TicketPriority priority, long version,
        Instant createdAt, Instant updatedAt, List<StatusChange> statusHistory, String resolution,
        @JsonInclude(JsonInclude.Include.NON_NULL) List<Activity> activityHistory,
        @JsonInclude(JsonInclude.Include.NON_NULL) TicketFeedbackService.Receipt feedback, TicketTiming timing)
        implements TicketUpdateResult {

    public record StatusChange(TicketStatus status, Instant occurredAt,
                               @JsonInclude(JsonInclude.Include.NON_NULL) String resolution) {
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    public record Activity(long sequence, long ticketVersion, SupportTicketEvent.Kind kind, UUID actorId,
                           String oldValue, String newValue, String reason, String resolution, Instant occurredAt) {
    }

    static TicketDetail from(SupportTicket ticket, List<UUID> files, List<StatusChange> history,
                             List<Activity> activity, TicketFeedbackService.Receipt feedback, TicketTiming timing) {
        return new TicketDetail(ticket.getId(), ticket.getCreatorAccountId(), ticket.getCreatorCompanyId(),
                ticket.getCategory().getId(), ticket.getConversationId(), ticket.getAssignedOfficerId(),
                ticket.getSubject(), ticket.getDescription(), files, ticket.getStatus(), ticket.getPriority(),
                ticket.getVersion(), ticket.getCreatedAt(), ticket.getUpdatedAt(), history,
                ticket.getResolutionSummary(), activity, feedback, timing);
    }
}
