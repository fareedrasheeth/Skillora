-- Unverified submissions cannot become readable tickets or ticket attachments.
CREATE TABLE support_suspension_appeal (
    id UUID PRIMARY KEY,
    request_key VARCHAR(255) NOT NULL UNIQUE,
    email VARCHAR(254) NOT NULL,
    suspension_reference VARCHAR(200) NOT NULL,
    grounds TEXT NOT NULL,
    file_name VARCHAR(150),
    content_type VARCHAR(32),
    evidence BYTEA,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    ticket_id UUID UNIQUE REFERENCES support_ticket(id),
    verified_by UUID,
    verified_at TIMESTAMP WITH TIME ZONE,
    status_digest VARCHAR(64) UNIQUE,
    expires_at TIMESTAMP WITH TIME ZONE,
    CHECK ((ticket_id IS NULL AND verified_by IS NULL AND verified_at IS NULL AND status_digest IS NULL AND expires_at IS NULL)
        OR (ticket_id IS NOT NULL AND verified_by IS NOT NULL AND verified_at IS NOT NULL
            AND status_digest IS NOT NULL AND expires_at IS NOT NULL AND evidence IS NULL))
);

CREATE INDEX pending_suspension_appeals ON support_suspension_appeal (verified_at, submitted_at, id);
