CREATE TABLE response_template (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES ticket_category(id),
    -- The shared account table is managed by the identity module.
    managed_by_account_id UUID NOT NULL,
    title TEXT NOT NULL CHECK (TRIM(title) <> ''),
    body TEXT NOT NULL CHECK (TRIM(body) <> ''),
    active BOOLEAN NOT NULL DEFAULT FALSE,
    version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX response_template_list_idx ON response_template (active, updated_at DESC, id);
CREATE INDEX response_template_category_idx ON response_template (category_id, active, updated_at DESC, id);
