package com.skillora.notifications;

import java.util.UUID;

/**
 * A notification to deliver.
 *
 * @param sourceEventId stable ID of the business event (e.g. {@code "quote-accepted:" + quoteId}); with recipient and
 *                      channel it is the deduplication key
 * @param eventType     machine type, e.g. {@code SERVICE_REQUEST_CREATED}
 * @param targetType    what the client opens: WORK_ORDER, SERVICE_REQUEST, VERIFICATION, VACANCY, ... (nullable)
 * @param targetId      ID of the target record (nullable)
 */
public record NotificationCommand(UUID recipientAccountId, String sourceEventId, String eventType, String title,
                                  String body, String targetType, String targetId, String channel) {

    public static final String CHANNEL_IN_APP = "IN_APP";

    public static NotificationCommand inApp(UUID recipient, String sourceEventId, String eventType, String title,
                                            String body, String targetType, Object targetId) {
        return new NotificationCommand(recipient, sourceEventId, eventType, title, body, targetType,
                targetId == null ? null : targetId.toString(), CHANNEL_IN_APP);
    }
}
