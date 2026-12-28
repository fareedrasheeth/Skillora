package com.skillora.audit;

import java.util.UUID;

/**
 * What to audit. Actor defaults to the current account (or none for anonymous/system events).
 * Build with {@code AuditEntry.of("OPERATION").target("account", id).reason("...")}.
 */
public record AuditEntry(UUID actorId, String operation, String targetType, String targetId, String reason, String details) {

    public static AuditEntry of(String operation) {
        return new AuditEntry(null, operation, null, null, null, null);
    }

    public AuditEntry actor(UUID actorId) { return new AuditEntry(actorId, operation, targetType, targetId, reason, details); }
    public AuditEntry target(String type, Object id) {
        return new AuditEntry(actorId, operation, type, id == null ? null : id.toString(), reason, details);
    }
    public AuditEntry reason(String reason) { return new AuditEntry(actorId, operation, targetType, targetId, reason, details); }
    public AuditEntry details(String details) { return new AuditEntry(actorId, operation, targetType, targetId, reason, details); }
}
