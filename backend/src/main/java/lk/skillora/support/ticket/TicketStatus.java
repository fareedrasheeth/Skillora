package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonCreator;

/** The support ticket's status is independent of any linked administrative case. */
public enum TicketStatus {
    OPEN,
    ASSIGNED,
    IN_PROGRESS,
    WAITING_FOR_USER,
    REFERRED_TO_ADMIN,
    RESOLVED,
    CLOSED,
    REOPENED;

    public static final TicketStatus INITIAL = OPEN;

    @JsonCreator
    public static TicketStatus fromName(String name) {
        return valueOf(name);
    }

    boolean canMoveTo(TicketStatus next) {
        return switch (this) {
            case OPEN -> next == ASSIGNED;
            case ASSIGNED, WAITING_FOR_USER, REFERRED_TO_ADMIN -> next == IN_PROGRESS;
            case IN_PROGRESS -> next == WAITING_FOR_USER || next == REFERRED_TO_ADMIN || next == RESOLVED;
            case RESOLVED -> next == CLOSED || next == REOPENED;
            case CLOSED -> next == REOPENED;
            case REOPENED -> next == IN_PROGRESS || next == ASSIGNED;
        };
    }
}
