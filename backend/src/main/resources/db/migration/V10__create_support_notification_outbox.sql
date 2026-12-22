-- Pending work is committed alongside the support action that produced it.
CREATE TABLE support_notification_outbox (
    id UUID PRIMARY KEY,
    source_event_id UUID NOT NULL,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id) ON DELETE CASCADE,
    recipient_account_id UUID NOT NULL,
    kind VARCHAR(32) NOT NULL,
    channel VARCHAR(16) NOT NULL DEFAULT 'IN_APP' CHECK (channel = 'IN_APP'),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    available_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (source_event_id, recipient_account_id, channel)
);

CREATE INDEX support_notification_due ON support_notification_outbox (available_at, id);

-- Support-only inbox until the shared notification service is available.
CREATE TABLE support_notification (
    id UUID PRIMARY KEY,
    source_event_id UUID NOT NULL,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id) ON DELETE CASCADE,
    recipient_account_id UUID NOT NULL,
    kind VARCHAR(32) NOT NULL,
    channel VARCHAR(16) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    delivered_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (source_event_id, recipient_account_id, channel)
);

CREATE INDEX support_notification_recipient ON support_notification (recipient_account_id, created_at DESC, id);
