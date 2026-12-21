-- Administration grants visibility per category. The officer role alone grants no queue rows.
CREATE TABLE support_queue_access (
    officer_account_id UUID NOT NULL,
    category_id UUID NOT NULL REFERENCES ticket_category(id),
    PRIMARY KEY (officer_account_id, category_id)
);
