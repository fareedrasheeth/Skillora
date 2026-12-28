package com.skillora.notifications;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import java.time.Clock;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

/**
 * Durable notification events. Other modules call {@link #notify(NotificationCommand)} inside their own
 * transaction so the notification commits with the business change. Duplicates (same source event, recipient and
 * channel) are skipped. Delivery to push/email channels would read these rows; only IN_APP exists today.
 */
@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final Clock clock;

    public NotificationService(NotificationRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** @return the new notification, or empty when it was a duplicate */
    @Transactional
    public Optional<Notification> notify(NotificationCommand command) {
        if (command.recipientAccountId() == null || blank(command.sourceEventId()) || blank(command.eventType())
                || blank(command.title()) || blank(command.channel())) {
            throw new IllegalArgumentException("recipient, sourceEventId, eventType, title and channel are required");
        }
        if (repository.existsBySourceEventIdAndRecipientAccountIdAndChannel(
                command.sourceEventId(), command.recipientAccountId(), command.channel())) {
            return Optional.empty();
        }
        return Optional.of(repository.save(new Notification(command, clock.instant())));
    }

    @Transactional(readOnly = true)
    public Page<Notification> list(CurrentAccount account, boolean unreadOnly, Pageable pageable) {
        return unreadOnly
                ? repository.findByRecipientAccountIdAndReadAtIsNull(account.id(), pageable)
                : repository.findByRecipientAccountId(account.id(), pageable);
    }

    @Transactional(readOnly = true)
    public long unreadCount(CurrentAccount account) {
        return repository.countByRecipientAccountIdAndReadAtIsNull(account.id());
    }

    /** Marks one of the caller's own notifications read; someone else's is reported as 404. */
    @Transactional
    public void markRead(CurrentAccount account, UUID id) {
        Notification n = repository.findByIdAndRecipientAccountId(id, account.id()).orElseThrow(ApiException::notFound);
        n.markRead(clock.instant());
    }

    @Transactional
    public int markAllRead(CurrentAccount account) {
        return repository.markAllRead(account.id(), clock.instant());
    }

    private static boolean blank(String s) {
        return s == null || s.isBlank();
    }
}
