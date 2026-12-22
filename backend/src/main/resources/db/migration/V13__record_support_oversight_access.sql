CREATE TABLE support_oversight_audit (
    request_id UUID PRIMARY KEY,
    admin_account_id UUID NOT NULL,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    purpose VARCHAR(16) NOT NULL CHECK (purpose IN ('AUDIT', 'REFERRAL')),
    reason VARCHAR(500) NOT NULL,
    operation VARCHAR(16) NOT NULL CHECK (operation IN ('LIST', 'DETAIL', 'CONVERSATION', 'MESSAGES', 'DOWNLOAD')),
    file_id UUID,
    CHECK ((operation = 'DOWNLOAD') = (file_id IS NOT NULL))
);

-- Preserve the identifiers reviewed even after grants expire or source records are removed.
CREATE TABLE support_oversight_audit_ticket (
    request_id UUID NOT NULL REFERENCES support_oversight_audit (request_id),
    ticket_id UUID NOT NULL,
    PRIMARY KEY (request_id, ticket_id)
);

CREATE INDEX support_oversight_by_admin ON support_oversight_audit (admin_account_id, occurred_at);
CREATE INDEX support_oversight_by_ticket ON support_oversight_audit_ticket (ticket_id);
