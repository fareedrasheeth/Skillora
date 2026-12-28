-- One-time codes (email verification, password reset) and suspension appeals.
CREATE TABLE account_code (
    id           UUID                     NOT NULL PRIMARY KEY,
    account_id   UUID                     NOT NULL,
    purpose      VARCHAR(30)              NOT NULL,
    code_hash    VARCHAR(64)              NOT NULL,
    attempts     INTEGER                  NOT NULL,
    expires_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    consumed_at  TIMESTAMP WITH TIME ZONE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_account_code_account FOREIGN KEY (account_id) REFERENCES account (id),
    CONSTRAINT ck_account_code_purpose CHECK (purpose IN ('EMAIL_VERIFICATION', 'PASSWORD_RESET'))
);
CREATE INDEX ix_account_code_lookup ON account_code (account_id, purpose);

CREATE TABLE suspension_appeal (
    id              UUID                     NOT NULL PRIMARY KEY,
    account_id      UUID                     NOT NULL,
    suspension_ref  VARCHAR(40)              NOT NULL,
    grounds         VARCHAR(4000)            NOT NULL,
    file_ids        VARCHAR(1000),
    status          VARCHAR(20)              NOT NULL,
    created_at      TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_suspension_appeal_account FOREIGN KEY (account_id) REFERENCES account (id)
);
CREATE INDEX ix_suspension_appeal_account ON suspension_appeal (account_id);
