-- Administration grants these capabilities independently of queue and ticket access.
-- Account foreign keys depend on the shared account table.
CREATE TABLE support_content_access (
    account_id UUID NOT NULL,
    capability VARCHAR(32) NOT NULL CHECK (capability IN ('MANAGE_CONTENT', 'REVIEW_HELP')),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (account_id, capability)
);
