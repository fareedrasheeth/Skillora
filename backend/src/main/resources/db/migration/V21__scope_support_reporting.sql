-- Administration grants aggregate access independently from reading an individual ticket.
CREATE TABLE support_reporting_access (
    account_id UUID NOT NULL,
    role_name VARCHAR(32) NOT NULL REFERENCES platform_role(name)
        CHECK (role_name IN ('CUSTOMER_SUPPORT_OFFICER', 'ADMINISTRATOR')),
    category_id UUID NOT NULL REFERENCES ticket_category(id),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    PRIMARY KEY (account_id, role_name, category_id)
);

CREATE INDEX support_ticket_reporting_period ON support_ticket (category_id, created_at, id);
CREATE INDEX ticket_event_reporting_period ON support_ticket_event (ticket_id, occurred_at);
