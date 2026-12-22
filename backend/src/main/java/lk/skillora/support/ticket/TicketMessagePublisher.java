package lk.skillora.support.ticket;

import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
class TicketMessagePublisher {
    private final SimpMessagingTemplate broker;

    TicketMessagePublisher(SimpMessagingTemplate broker) {
        this.broker = broker;
    }

    // A rolled-back send must never appear on a participant's live connection.
    @TransactionalEventListener
    public void afterCommit(TicketMessageService.MessageCreated event) {
        broker.convertAndSend(TicketSocketConfig.TOPIC + event.ticketId(), event);
    }
}
