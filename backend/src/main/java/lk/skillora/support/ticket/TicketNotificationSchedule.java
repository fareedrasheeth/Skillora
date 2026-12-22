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

    TicketNotificationSchedule(TicketNotificationWorker worker) {
        this.worker = worker;
    }

    @Scheduled(fixedDelayString = "${support.notifications.poll-delay:5s}")
    void poll() {
        worker.deliverPending();
    }
}
