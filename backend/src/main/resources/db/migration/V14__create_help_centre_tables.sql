CREATE TABLE article_category (
    id UUID PRIMARY KEY,
    name TEXT NOT NULL CHECK (TRIM(name) <> ''),
    normalized_name TEXT NOT NULL UNIQUE CHECK (normalized_name = LOWER(TRIM(name))),
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL
);

-- Account foreign keys depend on the shared account table.
CREATE TABLE knowledge_article (
    id UUID PRIMARY KEY,
    category_id UUID NOT NULL REFERENCES article_category(id),
    author_account_id UUID NOT NULL,
    status VARCHAR(16) NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED', 'ARCHIVED')),
    draft_revision_id UUID,
    published_revision_id UUID,
    published_at TIMESTAMP WITH TIME ZONE,
    version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    CONSTRAINT article_distinct_revisions CHECK (draft_revision_id <> published_revision_id),
    -- Archiving hides the last publication but retains its revision and publication time.
    CONSTRAINT article_publication_state CHECK (
        (status = 'DRAFT' AND published_revision_id IS NULL AND published_at IS NULL)
        OR (status IN ('PUBLISHED', 'ARCHIVED') AND published_revision_id IS NOT NULL AND published_at IS NOT NULL)
    )
);

CREATE TABLE knowledge_article_revision (
    id UUID PRIMARY KEY,
    article_id UUID NOT NULL REFERENCES knowledge_article(id),
    revision INTEGER NOT NULL CHECK (revision > 0),
    author_account_id UUID NOT NULL,
    category_id UUID NOT NULL REFERENCES article_category(id),
    title TEXT NOT NULL CHECK (TRIM(title) <> ''),
    content TEXT NOT NULL CHECK (TRIM(content) <> ''),
    created_at TIMESTAMP WITH TIME ZONE NOT NULL,
    UNIQUE (article_id, revision),
    UNIQUE (article_id, id)
);

-- An article may only point at its own revisions.
ALTER TABLE knowledge_article ADD CONSTRAINT article_draft_revision
    FOREIGN KEY (id, draft_revision_id) REFERENCES knowledge_article_revision(article_id, id);
ALTER TABLE knowledge_article ADD CONSTRAINT article_published_revision
    FOREIGN KEY (id, published_revision_id) REFERENCES knowledge_article_revision(article_id, id);

CREATE INDEX article_publication_idx ON knowledge_article (status, published_at DESC, id);
CREATE INDEX article_category_idx ON knowledge_article (category_id, status, published_at DESC, id);

CREATE TABLE article_feedback (
    revision_id UUID NOT NULL REFERENCES knowledge_article_revision(id),
    account_id UUID NOT NULL,
    helpful BOOLEAN NOT NULL,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL,
    PRIMARY KEY (revision_id, account_id)
);
