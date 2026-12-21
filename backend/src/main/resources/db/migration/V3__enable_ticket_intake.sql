INSERT INTO ticket_category (id, name, normalized_name, created_at, updated_at) VALUES
    ('f02c8eef-a24f-4575-bf50-993646330201', 'Support with a reference', 'support with a reference', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('f02c8eef-a24f-4575-bf50-993646330202', 'Account and profile', 'account and profile', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('f02c8eef-a24f-4575-bf50-993646330203', 'Verification', 'verification', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('f02c8eef-a24f-4575-bf50-993646330204', 'Bookings and quotes', 'bookings and quotes', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('f02c8eef-a24f-4575-bf50-993646330205', 'Warranty and rework', 'warranty and rework', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
    ('f02c8eef-a24f-4575-bf50-993646330206', 'Other', 'other', CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
ON CONFLICT DO NOTHING;

-- A ticket and its creator's conversation membership are created together.
CREATE TABLE conversation (
    id UUID PRIMARY KEY,
    purpose VARCHAR(32) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE conversation_participant (
    conversation_id UUID NOT NULL REFERENCES conversation(id),
    account_id UUID NOT NULL,
    PRIMARY KEY (conversation_id, account_id)
);

INSERT INTO conversation (id, purpose, created_at)
SELECT conversation_id, 'SUPPORT', created_at FROM support_ticket;

INSERT INTO conversation_participant (conversation_id, account_id)
SELECT conversation_id, creator_account_id FROM support_ticket;

ALTER TABLE support_ticket ADD CONSTRAINT ticket_conversation_fk
    FOREIGN KEY (conversation_id) REFERENCES conversation(id);

CREATE TABLE support_ticket_attachment (
    ticket_id UUID NOT NULL REFERENCES support_ticket(id),
    file_id UUID NOT NULL,
    PRIMARY KEY (ticket_id, file_id)
);

-- A concurrent retry waits for the first transaction to commit or roll back.
CREATE TABLE ticket_creation_request (
    account_id UUID NOT NULL,
    request_key VARCHAR(255) NOT NULL,
    response_body TEXT,
    PRIMARY KEY (account_id, request_key)
);
