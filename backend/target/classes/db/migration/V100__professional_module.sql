-- Professional Management module schema (V100-V199 reserved for professional module).
-- Portable SQL: runs on PostgreSQL (production) and H2 in PostgreSQL mode (tests).
-- No user or login accounts are seeded; only reference catalogues.

CREATE TABLE service_category (
    id          VARCHAR(64)  NOT NULL PRIMARY KEY,
    slug        VARCHAR(64)  NOT NULL,
    name        VARCHAR(120) NOT NULL,
    description VARCHAR(500) NOT NULL,
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT uq_service_category_slug UNIQUE (slug)
);

INSERT INTO service_category (id, slug, name, description, active) VALUES
    ('air-conditioning', 'ac-repair', 'Air conditioning', 'Installation, servicing, and repair of air-conditioning systems.', TRUE),
    ('electrical', 'electrical', 'Electrical', 'Residential electrical installation, inspection, and repair.', TRUE),
    ('plumbing', 'plumbing', 'Plumbing', 'Pipe, fixture, drainage, and water-system services.', TRUE),
    ('appliance-repair', 'appliance-repair', 'Appliance repair', 'Diagnosis and repair for common household appliances.', TRUE),
    ('carpentry', 'carpentry', 'Carpentry', 'Furniture, fittings, and small construction work.', TRUE),
    ('painting', 'painting', 'Painting', 'Interior and exterior surface preparation and painting.', TRUE);

CREATE TABLE canonical_skill (
    id          VARCHAR(80)  NOT NULL PRIMARY KEY,
    name        VARCHAR(120) NOT NULL,
    category_id VARCHAR(64),
    active      BOOLEAN      NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_canonical_skill_category FOREIGN KEY (category_id) REFERENCES service_category (id)
);

INSERT INTO canonical_skill (id, name, category_id, active) VALUES
    ('ac_servicing', 'AC servicing', 'air-conditioning', TRUE),
    ('leak_testing', 'Leak testing', 'air-conditioning', TRUE),
    ('electrical_diagnostics', 'Electrical diagnostics', 'electrical', TRUE),
    ('customer_communication', 'Customer communication', NULL, TRUE),
    ('pipe_fitting', 'Pipe fitting', 'plumbing', TRUE),
    ('drain_cleaning', 'Drain cleaning', 'plumbing', TRUE),
    ('wiring_installation', 'Wiring installation', 'electrical', TRUE),
    ('appliance_diagnostics', 'Appliance diagnostics', 'appliance-repair', TRUE),
    ('cabinet_making', 'Cabinet making', 'carpentry', TRUE),
    ('interior_painting', 'Interior painting', 'painting', TRUE);

CREATE TABLE skill_alias (
    alias    VARCHAR(120) NOT NULL PRIMARY KEY,
    skill_id VARCHAR(80)  NOT NULL,
    CONSTRAINT fk_skill_alias_skill FOREIGN KEY (skill_id) REFERENCES canonical_skill (id)
);

INSERT INTO skill_alias (alias, skill_id) VALUES
    ('hvac servicing', 'ac_servicing'),
    ('ac repair', 'ac_servicing'),
    ('split ac servicing', 'ac_servicing'),
    ('refrigerant leak testing', 'leak_testing'),
    ('electrical fault finding', 'electrical_diagnostics'),
    ('inverter diagnostics', 'electrical_diagnostics'),
    ('client communication', 'customer_communication'),
    ('plumbing pipe fitting', 'pipe_fitting'),
    ('house wiring', 'wiring_installation');

CREATE TABLE professional_profile (
    account_id            UUID                     NOT NULL PRIMARY KEY,
    service_category_id   VARCHAR(64),
    service_category_name VARCHAR(120),
    service_areas         VARCHAR(500),
    verified              BOOLEAN                  NOT NULL DEFAULT FALSE,
    version               BIGINT                   NOT NULL DEFAULT 0,
    updated_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_prof_profile_account FOREIGN KEY (account_id) REFERENCES account (id),
    CONSTRAINT fk_prof_profile_category FOREIGN KEY (service_category_id) REFERENCES service_category (id)
);

CREATE TABLE professional_skill (
    id                 UUID         NOT NULL PRIMARY KEY,
    account_id         UUID         NOT NULL,
    skill_name         VARCHAR(120) NOT NULL,
    canonical_skill_id VARCHAR(80),
    display_order      INTEGER      NOT NULL DEFAULT 0,
    CONSTRAINT fk_prof_skill_account FOREIGN KEY (account_id) REFERENCES account (id),
    CONSTRAINT fk_prof_skill_canonical FOREIGN KEY (canonical_skill_id) REFERENCES canonical_skill (id),
    CONSTRAINT uq_prof_skill_name UNIQUE (account_id, skill_name)
);
CREATE INDEX ix_prof_skill_account ON professional_skill (account_id, display_order);

CREATE TABLE portfolio_sample (
    id                 UUID                     NOT NULL PRIMARY KEY,
    account_id         UUID                     NOT NULL,
    title              VARCHAR(160)             NOT NULL,
    description        VARCHAR(1000)            NOT NULL,
    evidence_reference VARCHAR(500),
    evidence_file_id   UUID,
    created_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at         TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_portfolio_account FOREIGN KEY (account_id) REFERENCES account (id),
    CONSTRAINT fk_portfolio_file FOREIGN KEY (evidence_file_id) REFERENCES file_asset (id)
);
CREATE INDEX ix_portfolio_account ON portfolio_sample (account_id, created_at);

CREATE TABLE verification_submission (
    id                        UUID                     NOT NULL PRIMARY KEY,
    account_id                UUID                     NOT NULL,
    legal_name                VARCHAR(160)             NOT NULL,
    identity_file_id          UUID                     NOT NULL,
    trade_certificate_file_id UUID                     NOT NULL,
    status                    VARCHAR(30)              NOT NULL,
    review_notes              VARCHAR(1000),
    submitted_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    reviewed_at               TIMESTAMP WITH TIME ZONE,
    reviewed_by               UUID,
    version                   BIGINT                   NOT NULL DEFAULT 0,
    CONSTRAINT uq_verification_account UNIQUE (account_id),
    CONSTRAINT fk_verification_account FOREIGN KEY (account_id) REFERENCES account (id),
    CONSTRAINT fk_verification_id_file FOREIGN KEY (identity_file_id) REFERENCES file_asset (id),
    CONSTRAINT fk_verification_trade_file FOREIGN KEY (trade_certificate_file_id) REFERENCES file_asset (id),
    CONSTRAINT ck_verification_status CHECK (status IN ('PENDING', 'CORRECTION_REQUESTED', 'APPROVED', 'REJECTED'))
);

CREATE TABLE service_request (
    id                      VARCHAR(64)              NOT NULL PRIMARY KEY,
    professional_account_id UUID,
    service_category_id     VARCHAR(64),
    customer_name           VARCHAR(120)             NOT NULL,
    location                VARCHAR(160)             NOT NULL,
    distance_km             DOUBLE PRECISION,
    preferred_date          VARCHAR(60)              NOT NULL,
    preferred_time          VARCHAR(60)              NOT NULL,
    title                   VARCHAR(160)             NOT NULL,
    description             VARCHAR(2000)            NOT NULL,
    urgency                 VARCHAR(30)              NOT NULL,
    attachment_name         VARCHAR(200),
    attachment_file_id      UUID,
    status                  VARCHAR(30)              NOT NULL,
    version                 BIGINT                   NOT NULL DEFAULT 0,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sr_account FOREIGN KEY (professional_account_id) REFERENCES account (id),
    CONSTRAINT fk_sr_category FOREIGN KEY (service_category_id) REFERENCES service_category (id),
    CONSTRAINT fk_sr_file FOREIGN KEY (attachment_file_id) REFERENCES file_asset (id),
    CONSTRAINT ck_sr_status CHECK (status IN ('OPEN', 'QUOTED', 'BOOKED', 'CLOSED', 'CANCELLED'))
);
CREATE INDEX ix_sr_category_status ON service_request (service_category_id, status, created_at);
CREATE INDEX ix_sr_prof ON service_request (professional_account_id, created_at);

CREATE TABLE quotation (
    id                      UUID                     NOT NULL PRIMARY KEY,
    service_request_id      VARCHAR(64)              NOT NULL,
    professional_account_id UUID                     NOT NULL,
    status                  VARCHAR(30)              NOT NULL,
    warranty                VARCHAR(300)             NOT NULL,
    total_amount            BIGINT                   NOT NULL,
    booking_id              VARCHAR(64),
    version                 BIGINT                   NOT NULL DEFAULT 0,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_quote_sr FOREIGN KEY (service_request_id) REFERENCES service_request (id),
    CONSTRAINT fk_quote_account FOREIGN KEY (professional_account_id) REFERENCES account (id),
    CONSTRAINT uq_quote_sr_prof UNIQUE (service_request_id, professional_account_id),
    CONSTRAINT ck_quote_status CHECK (status IN ('SENT', 'REVISED', 'ACCEPTED', 'DECLINED', 'WITHDRAWN')),
    CONSTRAINT ck_quote_total CHECK (total_amount > 0)
);

CREATE TABLE quotation_item (
    id            UUID         NOT NULL PRIMARY KEY,
    quotation_id  UUID         NOT NULL,
    description   VARCHAR(300) NOT NULL,
    amount        BIGINT       NOT NULL,
    display_order INTEGER      NOT NULL DEFAULT 0,
    CONSTRAINT fk_quote_item_quote FOREIGN KEY (quotation_id) REFERENCES quotation (id) ON DELETE CASCADE,
    CONSTRAINT ck_quote_item_amount CHECK (amount > 0)
);
CREATE INDEX ix_quote_item_quote ON quotation_item (quotation_id, display_order);

CREATE TABLE professional_availability (
    account_id    UUID                     NOT NULL PRIMARY KEY,
    days_csv      VARCHAR(60)              NOT NULL,
    start_time    VARCHAR(5)               NOT NULL,
    end_time      VARCHAR(5)               NOT NULL,
    repeat_weekly BOOLEAN                  NOT NULL DEFAULT TRUE,
    version       BIGINT                   NOT NULL DEFAULT 0,
    updated_at    TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_availability_account FOREIGN KEY (account_id) REFERENCES account (id)
);

CREATE TABLE schedule_event (
    id                      VARCHAR(64)              NOT NULL PRIMARY KEY,
    professional_account_id UUID                     NOT NULL,
    kind                    VARCHAR(20)              NOT NULL,
    day_of_week             VARCHAR(3)               NOT NULL,
    event_date              VARCHAR(10)              NOT NULL,
    start_time              VARCHAR(5)               NOT NULL,
    end_time                VARCHAR(5)               NOT NULL,
    start_minutes           INTEGER                  NOT NULL,
    end_minutes             INTEGER                  NOT NULL,
    duration_minutes        INTEGER                  NOT NULL,
    title                   VARCHAR(160)             NOT NULL,
    customer_name           VARCHAR(120),
    location                VARCHAR(160),
    detail                  VARCHAR(300),
    status                  VARCHAR(30),
    quote_id                UUID,
    work_order_id           VARCHAR(64),
    reason                  VARCHAR(500),
    version                 BIGINT                   NOT NULL DEFAULT 0,
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sched_account FOREIGN KEY (professional_account_id) REFERENCES account (id),
    CONSTRAINT fk_sched_quote FOREIGN KEY (quote_id) REFERENCES quotation (id),
    CONSTRAINT ck_sched_kind CHECK (kind IN ('BLOCKED', 'BOOKING')),
    CONSTRAINT ck_sched_times CHECK (end_minutes > start_minutes)
);
CREATE INDEX ix_sched_lookup ON schedule_event (professional_account_id, day_of_week, event_date);

CREATE TABLE work_order (
    id                          VARCHAR(64)              NOT NULL PRIMARY KEY,
    professional_account_id     UUID                     NOT NULL,
    booking_id                  VARCHAR(64),
    quote_id                    UUID,
    conversation_id             VARCHAR(80)              NOT NULL,
    title                       VARCHAR(160)             NOT NULL,
    status                      VARCHAR(30)              NOT NULL,
    customer_name               VARCHAR(120)             NOT NULL,
    location                    VARCHAR(160)             NOT NULL,
    address                     VARCHAR(300)             NOT NULL,
    service_date                VARCHAR(60)              NOT NULL,
    time_range                  VARCHAR(40)              NOT NULL,
    summary                     VARCHAR(1000)            NOT NULL,
    agreed_total                BIGINT                   NOT NULL,
    warranty                    VARCHAR(300)             NOT NULL,
    completion_summary          VARCHAR(500),
    completion_parts_used       VARCHAR(500),
    completion_evidence_file_id UUID,
    completion_submitted_at     TIMESTAMP WITH TIME ZONE,
    completion_revision         INTEGER,
    correction_request          VARCHAR(1000),
    completed_at                TIMESTAMP WITH TIME ZONE,
    customer_rating             INTEGER,
    customer_review             VARCHAR(1000),
    version                     BIGINT                   NOT NULL DEFAULT 0,
    created_at                  TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at                  TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT uq_wo_conversation UNIQUE (conversation_id),
    CONSTRAINT fk_wo_account FOREIGN KEY (professional_account_id) REFERENCES account (id),
    CONSTRAINT fk_wo_booking FOREIGN KEY (booking_id) REFERENCES schedule_event (id),
    CONSTRAINT fk_wo_quote FOREIGN KEY (quote_id) REFERENCES quotation (id),
    CONSTRAINT fk_wo_evidence_file FOREIGN KEY (completion_evidence_file_id) REFERENCES file_asset (id),
    CONSTRAINT ck_wo_status CHECK (status IN ('SCHEDULED', 'IN_PROGRESS', 'AWAITING_REVIEW', 'CORRECTION_REQUESTED', 'COMPLETED')),
    CONSTRAINT ck_wo_rating CHECK (customer_rating IS NULL OR (customer_rating >= 1 AND customer_rating <= 5))
);
CREATE INDEX ix_wo_account_status ON work_order (professional_account_id, status, completed_at);

CREATE TABLE service_conversation_message (
    id                UUID                     NOT NULL PRIMARY KEY,
    conversation_id   VARCHAR(80)              NOT NULL,
    work_order_id     VARCHAR(64)              NOT NULL,
    sender_account_id UUID                     NOT NULL,
    sender_role       VARCHAR(30)              NOT NULL,
    body              VARCHAR(1000),
    file_ids          VARCHAR(1000),
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_svc_msg_wo FOREIGN KEY (work_order_id) REFERENCES work_order (id)
);
CREATE INDEX ix_svc_msg_conv ON service_conversation_message (conversation_id, created_at);
