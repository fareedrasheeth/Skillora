-- Career, Recommendations, Support & Help Centre schema (V200-V299).
-- Portable SQL: runs on PostgreSQL (production) and H2 in PostgreSQL mode (tests).
-- No user or login accounts are seeded; only public reference catalogues and sample open vacancies.

CREATE TABLE vacancy (
    id                               VARCHAR(64)              NOT NULL PRIMARY KEY,
    title                            VARCHAR(160)             NOT NULL,
    company_name                     VARCHAR(160)             NOT NULL,
    company_verified                 BOOLEAN                  NOT NULL DEFAULT TRUE,
    company_active                   BOOLEAN                  NOT NULL DEFAULT TRUE,
    location                         VARCHAR(160)             NOT NULL,
    employment_type                  VARCHAR(60)              NOT NULL,
    workplace                        VARCHAR(60)              NOT NULL,
    summary                          VARCHAR(2000)            NOT NULL,
    qualification                    VARCHAR(200)             NOT NULL,
    experience                       VARCHAR(120)             NOT NULL,
    closing_date                     VARCHAR(80)              NOT NULL,
    skills_specified                 BOOLEAN                  NOT NULL DEFAULT TRUE,
    mandatory_qualification_required BOOLEAN                  NOT NULL DEFAULT FALSE,
    status                           VARCHAR(30)              NOT NULL DEFAULT 'PUBLISHED',
    created_at                       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT ck_vacancy_status CHECK (status IN ('DRAFT', 'PUBLISHED', 'CLOSED'))
);

CREATE TABLE vacancy_skill (
    vacancy_id VARCHAR(64) NOT NULL,
    skill_id   VARCHAR(80) NOT NULL,
    skill_name VARCHAR(120) NOT NULL,
    group_type VARCHAR(20) NOT NULL,
    PRIMARY KEY (vacancy_id, skill_id, group_type),
    CONSTRAINT fk_vs_vacancy FOREIGN KEY (vacancy_id) REFERENCES vacancy (id) ON DELETE CASCADE,
    CONSTRAINT fk_vs_skill FOREIGN KEY (skill_id) REFERENCES canonical_skill (id),
    CONSTRAINT ck_vs_group CHECK (group_type IN ('REQUIRED', 'PREFERRED'))
);

CREATE TABLE vacancy_application (
    id                      UUID                     NOT NULL PRIMARY KEY,
    vacancy_id              VARCHAR(64)              NOT NULL,
    professional_account_id UUID                     NOT NULL,
    professional_name       VARCHAR(160)             NOT NULL,
    motivation              VARCHAR(1000)            NOT NULL,
    status                  VARCHAR(30)              NOT NULL DEFAULT 'SUBMITTED',
    created_at              TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_va_vacancy FOREIGN KEY (vacancy_id) REFERENCES vacancy (id),
    CONSTRAINT fk_va_account FOREIGN KEY (professional_account_id) REFERENCES account (id),
    CONSTRAINT uq_va_vacancy_prof UNIQUE (vacancy_id, professional_account_id)
);

CREATE TABLE training_resource (
    id                 VARCHAR(64)  NOT NULL PRIMARY KEY,
    title              VARCHAR(200) NOT NULL,
    provider           VARCHAR(200) NOT NULL,
    url                VARCHAR(500),
    language           VARCHAR(40)  NOT NULL,
    cost_category      VARCHAR(40)  NOT NULL,
    last_reviewed_date VARCHAR(40)  NOT NULL,
    active             BOOLEAN      NOT NULL DEFAULT TRUE,
    reviewed           BOOLEAN      NOT NULL DEFAULT TRUE
);

CREATE TABLE training_resource_skill (
    resource_id VARCHAR(64) NOT NULL,
    skill_id    VARCHAR(80) NOT NULL,
    PRIMARY KEY (resource_id, skill_id),
    CONSTRAINT fk_trs_resource FOREIGN KEY (resource_id) REFERENCES training_resource (id) ON DELETE CASCADE,
    CONSTRAINT fk_trs_skill FOREIGN KEY (skill_id) REFERENCES canonical_skill (id)
);

-- Curated reference vacancies & training catalogue (no user accounts)
INSERT INTO vacancy (
    id, title, company_name, company_verified, company_active, location, employment_type, workplace,
    summary, qualification, experience, closing_date, skills_specified, mandatory_qualification_required, status, created_at
) VALUES
    ('VAC-204', 'HVAC technician', 'Serendib Services', TRUE, TRUE, 'Colombo', 'Full time', 'On site',
     'Maintain split systems for homes and offices. Work with a two-person service crew and record each customer visit.',
     'NVQ Level 4', '2 years or more', '28 December 2026', TRUE, FALSE, 'PUBLISHED', TIMESTAMP '2026-12-01 08:00:00+00'),
    ('VAC-205', 'Maintenance technician', 'Metro Build', TRUE, TRUE, 'Colombo', 'Part time', 'On site',
     'Support planned facilities maintenance and document completed inspections.',
     'Relevant trade qualification', '1 year or more', '2 January 2027', FALSE, TRUE, 'PUBLISHED', TIMESTAMP '2026-12-02 08:00:00+00');

INSERT INTO vacancy_skill (vacancy_id, skill_id, skill_name, group_type) VALUES
    ('VAC-204', 'ac_servicing', 'AC servicing', 'REQUIRED'),
    ('VAC-204', 'leak_testing', 'Leak testing', 'REQUIRED'),
    ('VAC-204', 'electrical_diagnostics', 'Electrical diagnostics', 'REQUIRED'),
    ('VAC-204', 'customer_communication', 'Customer communication', 'PREFERRED');

INSERT INTO training_resource (id, title, provider, url, language, cost_category, last_reviewed_date, active, reviewed) VALUES
    ('TR-001', 'Circuits and electronics', 'MIT OpenCourseWare',
     'https://ocw.mit.edu/courses/6-002-circuits-and-electronics-spring-2007/',
     'English', 'Free', '10 Dec 2026', TRUE, TRUE),
    ('TR-002', 'HVAC Service Fundamentals', 'Skillora Curated Catalogue',
     'https://www.energy.gov/eere/buildings/heating-cooling',
     'English', 'Free', '12 Dec 2026', TRUE, TRUE),
    ('TR-003', 'Customer Service Essentials', 'OpenLearn',
     'https://www.open.edu/openlearn/',
     'English', 'Free', '11 Dec 2026', TRUE, TRUE);

INSERT INTO training_resource_skill (resource_id, skill_id) VALUES
    ('TR-001', 'electrical_diagnostics'),
    ('TR-002', 'ac_servicing'),
    ('TR-002', 'leak_testing'),
    ('TR-003', 'customer_communication');

-- Support & Help Centre
CREATE TABLE ticket_category (
    id     VARCHAR(64)  NOT NULL PRIMARY KEY,
    name   VARCHAR(100) NOT NULL,
    active BOOLEAN      NOT NULL DEFAULT TRUE
);

INSERT INTO ticket_category (id, name, active) VALUES
    ('account-profile', 'Account & profile', TRUE),
    ('verification', 'Verification', TRUE),
    ('bookings', 'Bookings', TRUE),
    ('quotations', 'Quotations', TRUE),
    ('career', 'Career', TRUE),
    ('other', 'Other', TRUE);

CREATE TABLE support_ticket (
    id                   UUID                     NOT NULL PRIMARY KEY,
    requester_account_id UUID                     NOT NULL,
    subject              VARCHAR(120)             NOT NULL,
    description          VARCHAR(1000)            NOT NULL,
    category_id          VARCHAR(64)              NOT NULL,
    category_name        VARCHAR(100)             NOT NULL,
    status               VARCHAR(30)              NOT NULL,
    booking_id           VARCHAR(64),
    version              BIGINT                   NOT NULL DEFAULT 0,
    created_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at           TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_st_requester FOREIGN KEY (requester_account_id) REFERENCES account (id),
    CONSTRAINT fk_st_category FOREIGN KEY (category_id) REFERENCES ticket_category (id),
    CONSTRAINT ck_st_status CHECK (status IN ('OPEN', 'ASSIGNED', 'IN_PROGRESS', 'WAITING_FOR_USER',
                                              'REFERRED_TO_ADMIN', 'RESOLVED', 'CLOSED', 'REOPENED'))
);
CREATE INDEX ix_st_requester ON support_ticket (requester_account_id, created_at);

CREATE TABLE support_ticket_event (
    id               UUID                     NOT NULL PRIMARY KEY,
    ticket_id        UUID                     NOT NULL,
    event_type       VARCHAR(40)              NOT NULL,
    actor_account_id UUID,
    from_status      VARCHAR(30),
    to_status        VARCHAR(30),
    reason           VARCHAR(500),
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_ste_ticket FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE
);

CREATE TABLE support_message (
    id                UUID                     NOT NULL PRIMARY KEY,
    ticket_id         UUID                     NOT NULL,
    sequence_no       INTEGER                  NOT NULL,
    sender_account_id UUID                     NOT NULL,
    sender_role       VARCHAR(30)              NOT NULL,
    body              VARCHAR(1000),
    file_ids          VARCHAR(1000),
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sm_ticket FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE,
    CONSTRAINT uq_sm_seq UNIQUE (ticket_id, sequence_no)
);

CREATE TABLE support_read_marker (
    ticket_id          UUID                     NOT NULL,
    account_id         UUID                     NOT NULL,
    through_message_id UUID                     NOT NULL,
    read_at            TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (ticket_id, account_id),
    CONSTRAINT fk_srm_ticket FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE,
    CONSTRAINT fk_srm_account FOREIGN KEY (account_id) REFERENCES account (id)
);

CREATE TABLE support_referral (
    id         UUID                     NOT NULL PRIMARY KEY,
    ticket_id  UUID                     NOT NULL,
    case_type  VARCHAR(60),
    state      VARCHAR(40)              NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sr_ticket FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE
);

CREATE TABLE support_feedback (
    id           UUID                     NOT NULL PRIMARY KEY,
    ticket_id    UUID                     NOT NULL UNIQUE,
    rating       INTEGER                  NOT NULL,
    comment      VARCHAR(500),
    submitted_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT fk_sf_ticket FOREIGN KEY (ticket_id) REFERENCES support_ticket (id) ON DELETE CASCADE,
    CONSTRAINT ck_sf_rating CHECK (rating >= 1 AND rating <= 5)
);

CREATE TABLE help_article_category (
    id   VARCHAR(64)  NOT NULL PRIMARY KEY,
    name VARCHAR(100) NOT NULL
);

INSERT INTO help_article_category (id, name) VALUES
    ('verification', 'Verification'),
    ('account-profile', 'Account & profile'),
    ('bookings', 'Bookings');

CREATE TABLE help_article (
    id            VARCHAR(80)              NOT NULL PRIMARY KEY,
    category_id   VARCHAR(64)              NOT NULL,
    category_name VARCHAR(100)             NOT NULL,
    title         VARCHAR(200)             NOT NULL,
    summary       VARCHAR(500)             NOT NULL,
    content       VARCHAR(8000)            NOT NULL,
    status        VARCHAR(30)              NOT NULL,
    revision      INTEGER                  NOT NULL DEFAULT 1,
    version       BIGINT                   NOT NULL DEFAULT 0,
    published_at  TIMESTAMP WITH TIME ZONE,
    CONSTRAINT fk_ha_category FOREIGN KEY (category_id) REFERENCES help_article_category (id)
);

CREATE TABLE help_article_feedback (
    article_id VARCHAR(80)              NOT NULL,
    account_id UUID                     NOT NULL,
    helpful    BOOLEAN                  NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (article_id, account_id),
    CONSTRAINT fk_haf_article FOREIGN KEY (article_id) REFERENCES help_article (id) ON DELETE CASCADE,
    CONSTRAINT fk_haf_account FOREIGN KEY (account_id) REFERENCES account (id)
);

INSERT INTO help_article (id, category_id, category_name, title, summary, content, status, revision, version, published_at) VALUES
    ('verification-help', 'verification', 'Verification', 'How verification works',
     'Submit documents in your profile and check their status there.',
     E'Open your professional profile and choose Certificates & verification.\n\nSelect the current documents requested for your trade. Check the status in the same place and replace only a file that needs correction.\n\nFor an update, include your submission reference in a support ticket. Do not send identity documents, passwords, or payment details in support messages.',
     'PUBLISHED', 1, 0, TIMESTAMP '2026-12-01 08:00:00+00'),
    ('protect-account', 'account-profile', 'Account & profile', 'Protect your account',
     'Keep sign-in and identity information private.',
     E'Never share your password or sign-in code with another person.\n\nUse your profile settings for contact changes. Support can guide you, but cannot change your password or make account decisions for you.',
     'PUBLISHED', 1, 0, TIMESTAMP '2026-12-01 08:00:00+00'),
    ('bookings-and-quotes', 'bookings', 'Bookings', 'Bookings and quotations',
     'Find booking and quote information in your professional workspace.',
     E'Review service requests and quotations from Jobs. Confirmed visits and availability are shown in Schedule.\n\nIf you need help with a booking, contact support from that booking so its reference can be included.',
     'PUBLISHED', 1, 0, TIMESTAMP '2026-12-01 08:00:00+00');
