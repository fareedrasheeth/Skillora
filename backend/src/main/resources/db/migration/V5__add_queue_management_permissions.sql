-- Existing grants retain queue visibility without gaining management privileges.
ALTER TABLE support_queue_access ADD COLUMN active BOOLEAN NOT NULL DEFAULT TRUE;
ALTER TABLE support_queue_access ADD COLUMN can_manage_queue BOOLEAN NOT NULL DEFAULT FALSE;
