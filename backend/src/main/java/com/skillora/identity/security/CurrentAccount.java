package com.skillora.identity.security;

import java.util.Set;
import java.util.UUID;

/**
 * The authenticated acting account for the current request, resolved server-side from the JWT
 * subject and the database (roles, capabilities, status). Never derived from client-supplied IDs.
 * Add it as a controller method parameter to receive it.
 */
public record CurrentAccount(UUID id, String email, String fullName, Set<String> roles, Set<String> capabilities) {

    public boolean hasRole(String role) {
        return roles.contains(role);
    }

    public boolean hasCapability(String capability) {
        return capabilities.contains(capability);
    }

    public boolean isProfessional() {
        return roles.contains(Roles.PROFESSIONAL);
    }
}
