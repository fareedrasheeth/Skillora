CREATE TABLE article_publication_audit (
    request_id UUID PRIMARY KEY,
    actor_account_id UUID NOT NULL,
    article_id UUID NOT NULL,
    revision_id UUID NOT NULL,
    article_version BIGINT NOT NULL CHECK (article_version >= 0),
    action VARCHAR(16) NOT NULL CHECK (action IN ('PUBLISH', 'ARCHIVE')),
    occurred_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (article_id, revision_id) REFERENCES knowledge_article_revision(article_id, id),
    UNIQUE (article_id, article_version)
);
