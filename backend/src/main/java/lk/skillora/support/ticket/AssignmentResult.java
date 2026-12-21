package lk.skillora.support.ticket;

import java.util.UUID;

/** The assignee may see ticket details. Queue management alone permits only the queue view. */
sealed interface AssignmentResult permits TicketDetail, TicketQueryService.QueueItem {
    UUID id();
    TicketStatus status();
    long version();
}
