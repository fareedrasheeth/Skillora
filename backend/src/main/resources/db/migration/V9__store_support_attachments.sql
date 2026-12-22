-- Private support storage until the shared file service is available.
-- A null message_ticket_id identifies a ticket description upload before intake.
CREATE TABLE support_file_asset (
    id UUID PRIMARY KEY,
    uploader_account_id UUID NOT NULL,
    company_id UUID,
    message_ticket_id UUID REFERENCES support_ticket(id),
    file_name VARCHAR(150) NOT NULL,
    content_type VARCHAR(32) NOT NULL CHECK (content_type IN ('application/pdf', 'image/png', 'image/jpeg')),
    content BYTEA NOT NULL CHECK (OCTET_LENGTH(content) > 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX message_attachment_by_file ON message_attachment (file_id);
