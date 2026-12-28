package com.skillora.identity.security;

import com.skillora.identity.Account;
import com.skillora.identity.AccountRepository;
import com.skillora.identity.AccountStatus;
import com.skillora.platform.web.ErrorResponseWriter;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.filter.OncePerRequestFilter;

/**
 * Resolves the acting account for each request carrying a bearer token: verifies the JWT, reloads the
 * account (roles, capabilities, status, token version) from the database and rejects suspended or
 * revoked accounts. Requests without Authorization continue anonymously (protected routes then get 401).
 */
public class JwtAuthenticationFilter extends OncePerRequestFilter {

    private final JwtService jwtService;
    private final AccountRepository accounts;
    private final ErrorResponseWriter errors;

    public JwtAuthenticationFilter(JwtService jwtService, AccountRepository accounts, ErrorResponseWriter errors) {
        this.jwtService = jwtService;
        this.accounts = accounts;
        this.errors = errors;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String header = request.getHeader("Authorization");
        if (header == null || !header.regionMatches(true, 0, "Bearer ", 0, 7)) {
            chain.doFilter(request, response);
            return;
        }
        String token = header.substring(7).trim();
        JwtService.Verified verified;
        try {
            verified = jwtService.verify(token);
        } catch (JwtService.InvalidTokenException ex) {
            errors.write(request, response, 401, ex.isExpired() ? "TOKEN_EXPIRED" : "UNAUTHENTICATED",
                    ex.isExpired() ? "Your session has expired. Sign in again." : "Authentication is required.");
            return;
        }
        Optional<Account> found = accounts.findById(verified.accountId());
        if (found.isEmpty() || found.get().getTokenVersion() != verified.tokenVersion()) {
            errors.write(request, response, 401, "TOKEN_REVOKED", "Your session is no longer valid. Sign in again.");
            return;
        }
        Account account = found.get();
        if (account.getStatus() == AccountStatus.SUSPENDED) {
            errors.write(request, response, 403, "ACCOUNT_SUSPENDED", "This account is suspended.");
            return;
        }
        if (account.getStatus() != AccountStatus.ACTIVE) {
            errors.write(request, response, 403, "ACCOUNT_DISABLED", "This account is not active.");
            return;
        }
        CurrentAccount current = new CurrentAccount(account.getId(), account.getEmail(), account.getFullName(),
                Set.copyOf(account.getRoles()), Set.copyOf(account.getCapabilities()));
        List<GrantedAuthority> authorities = new ArrayList<>();
        current.roles().forEach(r -> authorities.add(new SimpleGrantedAuthority("ROLE_" + r)));
        current.capabilities().forEach(c -> authorities.add(new SimpleGrantedAuthority("CAP_" + c)));
        SecurityContextHolder.getContext().setAuthentication(new AccountAuthentication(current, authorities));
        chain.doFilter(request, response);
    }
}
