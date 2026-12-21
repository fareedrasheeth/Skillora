-- One update can change several fields, but each field changes only once per version.
ALTER TABLE support_ticket_event
    ADD CONSTRAINT ticket_event_version_kind UNIQUE (ticket_id, ticket_version, kind);
