package com.skillora.identity.security;

import java.util.Collection;
import org.springframework.security.authentication.AbstractAuthenticationToken;
import org.springframework.security.core.GrantedAuthority;

/** Authenticated principal holder. Authorities: {@code ROLE_<role>} and {@code CAP_<capability>}. */
public class AccountAuthentication extends AbstractAuthenticationToken {

    private final CurrentAccount account;

    public AccountAuthentication(CurrentAccount account, Collection<? extends GrantedAuthority> authorities) {
        super(authorities);
        this.account = account;
        setAuthenticated(true);
    }

    @Override
    public Object getCredentials() { return ""; }

    @Override
    public Object getPrincipal() { return account; }

    public CurrentAccount account() { return account; }
}
