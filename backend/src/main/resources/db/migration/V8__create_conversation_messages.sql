ALTER TABLE conversation_participant
    ADD COLUMN last_read_sequence BIGINT NOT NULL DEFAULT 0 CHECK (last_read_sequence >= 0);

CREATE TABLE message (
    id UUID PRIMARY KEY,
    conversation_id UUID NOT NULL REFERENCES conversation(id),
    message_sequence BIGINT NOT NULL CHECK (message_sequence > 0),
    -- Reassignment removes membership, but the sender remains part of the history.
    sender_account_id UUID NOT NULL,
    request_key VARCHAR(255) NOT NULL CHECK (TRIM(request_key) <> ''),
    body TEXT CHECK (body IS NULL OR TRIM(body) <> ''),
    request_additional_info BOOLEAN NOT NULL DEFAULT FALSE,
    sent_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT message_order UNIQUE (conversation_id, message_sequence),
    CONSTRAINT message_request UNIQUE (sender_account_id, request_key),
    CONSTRAINT information_request_body CHECK (NOT request_additional_info OR body IS NOT NULL)
);

-- Account and file foreign keys depend on the shared account and file_asset tables.
CREATE TABLE message_attachment (
    message_id UUID NOT NULL REFERENCES message(id),
    file_id UUID NOT NULL,
    file_position INTEGER NOT NULL CHECK (file_position >= 0),
    PRIMARY KEY (message_id, file_id),
    UNIQUE (message_id, file_position)
);
