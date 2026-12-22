-- Administration provisions and revokes these grants. No administrator has implicit ticket access.
CREATE TABLE support_oversight_access (
    admin_account_id UUID NOT NULL,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id) ON DELETE CASCADE,
    purpose VARCHAR(16) NOT NULL CHECK (purpose IN ('AUDIT', 'REFERRAL')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (admin_account_id, purpose, ticket_id)
);
