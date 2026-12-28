package com.skillora.identity.security;

import com.skillora.platform.web.ApiException;
import java.util.UUID;

/**
 * Role, capability and record-level checks. Convention (API Conventions):
 * a known role/capability denial is 403; a record outside the caller's scope is 404 so existence is not leaked.
 */
public final class AccessGuard {

    private AccessGuard() {}

    public static void requireRole(CurrentAccount account, String role) {
        if (!account.hasRole(role)) {
            throw ApiException.forbidden("FORBIDDEN", "You do not have permission to perform this action.");
        }
    }

    public static void requireCapability(CurrentAccount account, String capability) {
        if (!account.hasCapability(capability)) {
            throw ApiException.forbidden("FORBIDDEN", "You do not have permission to perform this action.");
        }
    }

    /** Record-level ownership: anything not owned by the acting account is reported as 404. */
    public static void requireOwner(UUID ownerAccountId, CurrentAccount account) {
        if (ownerAccountId == null || !ownerAccountId.equals(account.id())) {
            throw ApiException.notFound();
        }
    }

    /** Returns the entity when {@code visible}, otherwise throws 404. */
    public static <T> T visibleOrNotFound(T entity, boolean visible) {
        if (entity == null || !visible) {
            throw ApiException.notFound();
        }
        return entity;
    }
}
