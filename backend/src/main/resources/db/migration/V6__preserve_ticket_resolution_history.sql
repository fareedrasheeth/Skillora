-- Keep the previous resolution when work resumes and the ticket summary is cleared.
ALTER TABLE support_ticket_event ADD COLUMN resolution_summary TEXT;
