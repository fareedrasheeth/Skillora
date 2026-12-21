CREATE TABLE ticket_category (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL CHECK (TRIM(name) <> ''),
    normalized_name TEXT NOT NULL UNIQUE CHECK (normalized_name = LOWER(TRIM(name))),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Account, company and conversation foreign keys depend on the shared schema.
CREATE TABLE support_ticket (
    id UUID PRIMARY KEY,
    creator_account_id UUID NOT NULL,
    creator_company_id UUID,
    assigned_officer_id UUID,
    category_id UUID NOT NULL REFERENCES ticket_category(id),
    conversation_id UUID NOT NULL UNIQUE,
    subject TEXT NOT NULL CHECK (TRIM(subject) <> ''),
    description TEXT NOT NULL CHECK (TRIM(description) <> ''),
    priority VARCHAR(16) NOT NULL DEFAULT 'MEDIUM'
        CHECK (priority IN ('LOW', 'MEDIUM', 'HIGH', 'URGENT')),
    status VARCHAR(32) NOT NULL DEFAULT 'OPEN'
        CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER',
                          'REFERRED_TO_ADMIN', 'RESOLVED', 'CLOSED', 'REOPENED')),
    resolution_summary TEXT,
    version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ticket_resolution_required CHECK (
        status NOT IN ('RESOLVED', 'CLOSED') OR
        (resolution_summary IS NOT NULL AND TRIM(resolution_summary) <> '')
    )
);

CREATE INDEX ticket_queue_idx ON support_ticket (status, updated_at DESC, id);
CREATE INDEX ticket_officer_idx ON support_ticket (assigned_officer_id, status, updated_at DESC, id);
CREATE INDEX ticket_creator_idx ON support_ticket (creator_account_id, updated_at DESC, id);

CREATE TABLE support_ticket_event (
    id UUID PRIMARY KEY,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id),
    actor_account_id UUID NOT NULL,
    request_id UUID NOT NULL,
    ticket_version BIGINT NOT NULL CHECK (ticket_version >= 0),
    event_sequence BIGINT NOT NULL CHECK (event_sequence >= 0),
    kind VARCHAR(32) NOT NULL CHECK (kind IN (
        'CREATED', 'ASSIGNMENT_CHANGED', 'CATEGORY_CHANGED', 'PRIORITY_CHANGED', 'STATUS_CHANGED'
    )),
    old_value TEXT,
    new_value TEXT,
    reason TEXT,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ticket_event_order UNIQUE (ticket_id, event_sequence)
);
