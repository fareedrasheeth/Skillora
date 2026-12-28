package com.skillora.identity.security;

import java.util.Optional;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;

/** Static access to the acting account for code that has no controller parameter available. */
public final class CurrentAccounts {

    private CurrentAccounts() {}

    public static Optional<CurrentAccount> current() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth instanceof AccountAuthentication aa) {
            return Optional.of(aa.account());
        }
        return Optional.empty();
    }

    /** @throws com.skillora.platform.web.ApiException 401 when nobody is signed in */
    public static CurrentAccount require() {
        return current().orElseThrow(() -> com.skillora.platform.web.ApiException.unauthorized(
                "UNAUTHENTICATED", "Authentication is required."));
    }
}
