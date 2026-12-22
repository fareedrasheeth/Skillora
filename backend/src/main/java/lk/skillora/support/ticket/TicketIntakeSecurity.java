package lk.skillora.support.ticket;

import org.springframework.beans.factory.ObjectProvider;
import org.springframework.boot.autoconfigure.condition.ConditionalOnWebApplication;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.web.AuthenticationEntryPoint;
import org.springframework.security.web.SecurityFilterChain;
import tools.jackson.databind.json.JsonMapper;

import java.util.Map;
import java.util.UUID;

@Configuration
@ConditionalOnWebApplication(type = ConditionalOnWebApplication.Type.SERVLET)
class TicketIntakeSecurity {

    @Bean
    SecurityFilterChain ticketSecurity(HttpSecurity http, ObjectProvider<JwtDecoder> decoders,
                                       JsonMapper json) throws Exception {
        // Without a configured issuer or a shared decoder, no bearer token is trusted.
        JwtDecoder decoder = decoders.getIfAvailable(() -> token -> {
            throw new BadJwtException("Ticket authentication is not configured.");
        });
        AuthenticationEntryPoint unauthorized = (request, response, error) -> {
            response.setStatus(HttpStatus.UNAUTHORIZED.value());
            response.setHeader(HttpHeaders.WWW_AUTHENTICATE, "Bearer");
            response.setContentType(MediaType.APPLICATION_JSON_VALUE);
            json.writeValue(response.getOutputStream(), new TicketController.ErrorResponse(
                    "UNAUTHORIZED", "A valid bearer token is required.", Map.of(), UUID.randomUUID()));
        };
        return http.securityMatcher("/api/v1/support/**")
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .csrf(csrf -> csrf.disable())
                // Browsers supply the bearer token in STOMP CONNECT after the WebSocket upgrade.
                .authorizeHttpRequests(requests -> requests
                        .requestMatchers(HttpMethod.GET, TicketSocketConfig.ENDPOINT).permitAll()
                        .anyRequest().authenticated())
                .exceptionHandling(errors -> errors.authenticationEntryPoint(unauthorized))
                .oauth2ResourceServer(server -> server.authenticationEntryPoint(unauthorized)
                        .jwt(jwt -> jwt.decoder(decoder)))
                .build();
    }
}
