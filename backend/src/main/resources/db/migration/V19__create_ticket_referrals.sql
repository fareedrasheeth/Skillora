CREATE TABLE support_referral_access (
    officer_account_id UUID PRIMARY KEY,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

CREATE TABLE ticket_referral (
    id UUID PRIMARY KEY,
    ticket_id UUID NOT NULL REFERENCES support_ticket(id),
    ticket_version BIGINT NOT NULL CHECK (ticket_version >= 0),
    officer_account_id UUID NOT NULL,
    case_type VARCHAR(32) NOT NULL CHECK (case_type IN (
        'DISPUTE', 'FRAUD', 'WARRANTY', 'REWORK', 'VERIFICATION', 'SUSPENSION_APPEAL',
        'SUSPICIOUS_ACTIVITY', 'POLICY_VIOLATION')),
    reason TEXT NOT NULL CHECK (TRIM(reason) <> ''),
    reference VARCHAR(200),
    case_id UUID,
    state VARCHAR(32) NOT NULL CHECK (state IN ('PENDING', 'LINKED', 'DISPOSITION_RECORDED')),
    approved_update TEXT,
    version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (ticket_id, ticket_version),
    CHECK ((state <> 'PENDING' AND case_id IS NOT NULL) OR (state <> 'LINKED' AND case_id IS NULL)),
    CHECK (approved_update IS NULL OR state = 'DISPOSITION_RECORDED'),
    -- A nullable unique key enforces one active referral on both PostgreSQL and H2.
    active_ticket_id UUID UNIQUE,
    CHECK ((state = 'DISPOSITION_RECORDED' AND active_ticket_id IS NULL)
        OR (state <> 'DISPOSITION_RECORDED' AND active_ticket_id IS NOT NULL AND active_ticket_id = ticket_id))
);

CREATE TABLE ticket_referral_evidence (
    referral_id UUID NOT NULL REFERENCES ticket_referral(id),
    file_id UUID NOT NULL REFERENCES support_file_asset(id),
    PRIMARY KEY (referral_id, file_id)
);

CREATE TABLE ticket_referral_audit (
    request_id UUID PRIMARY KEY,
    referral_id UUID NOT NULL REFERENCES ticket_referral(id),
    actor_account_id UUID NOT NULL,
    action VARCHAR(32) NOT NULL CHECK (action IN ('SUBMITTED', 'LINKED', 'DISPOSITION_RECORDED')),
    case_id UUID,
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    UNIQUE (referral_id, action)
);
