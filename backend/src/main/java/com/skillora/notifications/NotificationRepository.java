package com.skillora.notifications;

import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

public interface NotificationRepository extends JpaRepository<Notification, UUID> {

    boolean existsBySourceEventIdAndRecipientAccountIdAndChannel(String sourceEventId, UUID recipientAccountId, String channel);

    Page<Notification> findByRecipientAccountId(UUID recipientAccountId, Pageable pageable);

    Page<Notification> findByRecipientAccountIdAndReadAtIsNull(UUID recipientAccountId, Pageable pageable);

    Optional<Notification> findByIdAndRecipientAccountId(UUID id, UUID recipientAccountId);

    long countByRecipientAccountIdAndReadAtIsNull(UUID recipientAccountId);

    @Modifying
    @Query("update Notification n set n.readAt = :now where n.recipientAccountId = :recipient and n.readAt is null")
    int markAllRead(@Param("recipient") UUID recipient, @Param("now") java.time.Instant now);
}
