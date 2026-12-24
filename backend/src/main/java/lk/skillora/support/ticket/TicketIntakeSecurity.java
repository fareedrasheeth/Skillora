package lk.skillora.support.ticket;

import jakarta.servlet.http.HttpServletRequest;
import lk.skillora.support.help.ContentAccess;
import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationToken;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.UUID;
import java.util.function.BiPredicate;

@Configuration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
class TicketIntakeSecurity {
    private static final String ARTICLES = "/api/v1/help/articles";
    private static final String CATEGORIES = "/api/v1/help/article-categories";
    private static final String TEMPLATES = "/api/v1/support/response-templates";

    @Bean
    SecurityFilterChain ticketSecurity(HttpSecurity http, ObjectProvider<JwtDecoder> decoders,
                                       JsonMapper json, ContentAccess content) throws Exception {
        // Without a configured issuer or a shared decoder, no bearer token is trusted.
        JwtDecoder decoder = decoders.getIfAvailable(() -> token -> {
            throw new BadJwtException("Support authentication is not configured.");
        });
        AuthenticationEntryPoint unauthorized = (request, response, error) -> {
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            json.writeValue(response.getOutputStream(), new TicketErrors.ErrorResponse(
                    "UNAUTHORIZED", "A valid bearer token is required.", Map.of(), UUID.randomUUID()));
        };
        var manage = contentRule((actor, request) -> content.canManage(actor.accountId(), actor.roles()));
        var readHelp = contentRule((actor, request) -> {
            String[] scopes = request.getParameterValues("scope");
            if (scopes == null || (scopes.length == 1 && "published".equals(scopes[0]))) {
                return actor.canSubmit() || actor.isOfficer() || actor.roles().contains("ADMINISTRATOR");
            }
            return scopes.length == 1 && "management".equals(scopes[0])
                    && content.canReviewHelp(actor.accountId(), actor.roles());
        });
        var readTemplates = contentRule((actor, request) -> {
            String[] active = request.getParameterValues("active");
            if (active == null || (active.length == 1 && "true".equals(active[0]))) {
                return actor.isOfficer();
            }
            return active.length == 1 && "false".equals(active[0])
                    && content.canManage(actor.accountId(), actor.roles());
        });

        return http.securityMatcher("/api/v1/support/**", "/api/v1/help/**", "/api/v1/admin/support-referrals/**")
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                // Browsers supply the bearer token in STOMP CONNECT after the WebSocket upgrade.
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET, TicketSocketConfig.ENDPOINT).permitAll()
                        .requestMatchers(HttpMethod.POST, "/api/v1/support/suspension-appeals",
                                "/api/v1/support/suspension-appeals/status").permitAll()
                        .requestMatchers(HttpMethod.GET, ARTICLES + "/{id}/revisions")
                            .access(contentRule((actor, request) -> content.canReviewHelp(actor.accountId(), actor.roles())))
                        .requestMatchers(HttpMethod.GET, ARTICLES, ARTICLES + "/{id}", CATEGORIES,
                                "/api/v1/help/permissions").access(readHelp)
                        .requestMatchers(HttpMethod.PUT, ARTICLES + "/{id}/feedback")
                            .access(contentRule((actor, request) -> actor.canSubmit()))
                        .requestMatchers(HttpMethod.GET, TEMPLATES).access(readTemplates)
                        .requestMatchers(HttpMethod.POST, ARTICLES, ARTICLES + "/{id}/publication", CATEGORIES, TEMPLATES)
                            .access(manage)
                        .requestMatchers(HttpMethod.PUT, ARTICLES + "/{id}").access(manage)
                        .requestMatchers(HttpMethod.PATCH, CATEGORIES + "/{id}", TEMPLATES + "/{id}").access(manage)
                        .requestMatchers("/api/v1/help/**", TEMPLATES + "/**").denyAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(unauthorized)
                        .accessDeniedHandler((request, response, error) -> {
                            response.setStatus(HttpStatus.FORBIDDEN.value());
                            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
                            json.writeValue(response.getOutputStream(), new TicketErrors.ErrorResponse(
                                    "FORBIDDEN", "Access denied.", Map.of(), UUID.randomUUID()));
                        }))
                .oauth2ResourceServer(server -> server.authenticationEntryPoint(unauthorized)
                        .jwt(jwt -> jwt.decoder(decoder)))
                .build();
    }

    private static AuthorizationManager<RequestAuthorizationContext> contentRule(
            BiPredicate<TicketRequester, HttpServletRequest> allowed) {
        return (authentication, context) -> {
            if (!(authentication.get() instanceof JwtAuthenticationToken token) || !token.isAuthenticated()) {
                return new AuthorizationDecision(false);
            }
            TicketRequester actor;
            try {
                actor = TicketRequester.from(token.getToken());
            } catch (TicketIntakeException invalid) {
                throw new BadCredentialsException("Invalid account identity.", invalid);
            }
            return new AuthorizationDecision(allowed.test(actor, context.getRequest()));
        };
    }
}
