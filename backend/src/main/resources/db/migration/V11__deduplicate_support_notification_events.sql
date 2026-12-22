-- Keep the original fan-out final even when queued deliveries are removed or access changes.
CREATE TABLE support_notification_event (
    source_event_id UUID NOT NULL,
    channel VARCHAR(16) NOT NULL,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id) ON DELETE CASCADE,
    PRIMARY KEY (source_event_id, channel)
);

INSERT INTO support_notification_event (source_event_id, channel, ticket_id)
SELECT source_event_id, channel, ticket_id FROM support_notification_outbox
UNION
SELECT source_event_id, channel, ticket_id FROM support_notification;

ALTER TABLE support_notification ADD COLUMN read_at TIMESTAMP WITH TIME ZONE;
