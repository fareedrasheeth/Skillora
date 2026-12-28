package lk.skillora.support.ticket;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.scheduling.annotation.EnableScheduling;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@EnableScheduling
@ConditionalOnProperty(name = "support.notifications.scheduling-enabled", matchIfMissing = true)
class TicketNotificationSchedule {
    private final TicketNotificationWorker worker;
    private final TicketDeadlineWorker deadlines;

    TicketNotificationSchedule(TicketNotificationWorker worker, TicketDeadlineWorker deadlines) {
        this.worker = worker;
        this.deadlines = deadlines;
    }

    @Scheduled(fixedDelayString = "${support.timing.poll-delay:1m}")
    void checkDeadlines() {
        deadlines.scan();
    }

    @Scheduled(fixedDelayString = "${support.notifications.poll-delay:5s}")
    void poll() {
        worker.deliverPending();
    }
}
