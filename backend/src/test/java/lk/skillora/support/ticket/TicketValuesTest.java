package lk.skillora.support.ticket;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class TicketValuesTest {

    @Test
    void newTicketsStartOpenWithMediumPriority() {
        assertThat(TicketStatus.INITIAL).isEqualTo(TicketStatus.OPEN);
        assertThat(TicketPriority.DEFAULT).isEqualTo(TicketPriority.MEDIUM);
    }

    @Test
    void statusNamesMatchTheSupportApi() {
        assertThat(TicketStatus.values()).extracting(TicketStatus::name)
                .containsExactlyInAnyOrder(
                        "OPEN", "ASSIGNED", "IN_PROGRESS", "WAITING_FOR_USER",
                        "REFERRED_TO_ADMIN", "RESOLVED", "CLOSED", "REOPENED");
    }

    @Test
    void priorityNamesMatchTheSupportApi() {
        assertThat(TicketPriority.values()).extracting(TicketPriority::name)
                .containsExactlyInAnyOrder("LOW", "MEDIUM", "HIGH", "URGENT");
    }
}
