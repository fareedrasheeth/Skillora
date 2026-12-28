package com.skillora.notifications;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.web.ApiException;
import com.skillora.platform.web.PageParams;
import com.skillora.platform.web.PageResponse;
import java.time.Instant;
import java.util.Map;
import java.util.UUID;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/notifications")
public class NotificationController {

    /**
     * {@code type} mirrors {@code targetType} when present (what the Android client maps to a screen),
     * otherwise the event type; {@code reference} equals {@code targetId}.
     */
    public record NotificationView(String id, String type, String eventType, String title, String body, String detail,
                                   String targetType, String targetId, String reference, boolean read, Instant createdAt) {
        static NotificationView of(Notification n) {
            String type = n.getTargetType() != null ? n.getTargetType() : n.getEventType();
            return new NotificationView(n.getId().toString(), type, n.getEventType(), n.getTitle(), n.getBody(), n.getBody(),
                    n.getTargetType(), n.getTargetId(), n.getTargetId(), n.getReadAt() != null, n.getCreatedAt());
        }
    }

    private final NotificationService service;

    public NotificationController(NotificationService service) {
        this.service = service;
    }

    @GetMapping
    public PageResponse<NotificationView> list(CurrentAccount account,
                                               @RequestParam(required = false) Integer page,
                                               @RequestParam(required = false) Integer size,
                                               @RequestParam(defaultValue = "false") boolean unreadOnly) {
        var pageable = PageParams.of(page, size, Sort.by(Sort.Order.desc("createdAt"), Sort.Order.desc("id")));
        return PageResponse.of(service.list(account, unreadOnly, pageable), NotificationView::of);
    }

    @GetMapping("/unread-count")
    public Map<String, Long> unreadCount(CurrentAccount account) {
        return Map.of("unread", service.unreadCount(account));
    }

    @PutMapping("/read-all")
    public ResponseEntity<Void> readAll(CurrentAccount account) {
        service.markAllRead(account);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> read(CurrentAccount account, @PathVariable String id) {
        UUID uuid;
        try {
            uuid = UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw ApiException.notFound();
        }
        service.markRead(account, uuid);
        return ResponseEntity.noContent().build();
    }
}
