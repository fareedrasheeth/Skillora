package lk.skillora.support.ticket;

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
}
