package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonCreator;

public enum TicketPriority {
    LOW,
    MEDIUM,
    HIGH,
    URGENT;

    public static final TicketPriority DEFAULT = MEDIUM;

    // API values must stay independent of the enum declaration order.
    @JsonCreator
    public static TicketPriority fromName(String name) {
        return valueOf(name);
    }
}
