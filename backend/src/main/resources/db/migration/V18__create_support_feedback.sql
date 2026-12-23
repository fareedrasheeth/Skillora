CREATE TABLE support_feedback (
    ticket_id UUID PRIMARY KEY REFERENCES support_ticket(id),
    creator_account_id UUID NOT NULL,
    rating INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP
);
