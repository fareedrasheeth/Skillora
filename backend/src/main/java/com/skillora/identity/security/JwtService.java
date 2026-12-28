package com.skillora.identity.security;

import com.skillora.identity.Account;
import com.skillora.platform.config.SkilloraProperties;
import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtClaimsSet;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtEncoder;
import org.springframework.security.oauth2.jwt.JwtEncoderParameters;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.JwtValidators;
import org.springframework.security.oauth2.jwt.JwsHeader;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.security.oauth2.jwt.NimbusJwtEncoder;
import org.springframework.stereotype.Service;

/** Issues and verifies HS256 access tokens. Claims: sub=account id, tv=token version, iss, iat, exp, jti. */
@Service
public class JwtService {

    public record Issued(String token, Instant expiresAt, long expiresInSeconds) {}

    public record Verified(UUID accountId, int tokenVersion) {}

    public static class InvalidTokenException extends RuntimeException {
        private final boolean expired;
        public InvalidTokenException(boolean expired, Throwable cause) {
            super("Invalid token", cause);
            this.expired = expired;
        }
        public boolean isExpired() { return expired; }
    }

    private final SkilloraProperties properties;
    private final Clock clock;
    private final JwtEncoder encoder;
    private final JwtDecoder decoder;

    public JwtService(SkilloraProperties properties, Clock clock) {
        this.properties = properties;
        this.clock = clock;
        byte[] secret = properties.jwt().secret() == null ? new byte[0] : properties.jwt().secret().getBytes(StandardCharsets.UTF_8);
        if (secret.length < 32) {
            throw new IllegalStateException("skillora.jwt.secret (JWT_SECRET) must be at least 32 bytes long.");
        }
        SecretKey key = new SecretKeySpec(secret, "HmacSHA256");
        this.encoder = new NimbusJwtEncoder(new ImmutableSecret<>(key));
        NimbusJwtDecoder nimbus = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
        nimbus.setJwtValidator(JwtValidators.createDefaultWithIssuer(properties.jwt().issuer()));
        this.decoder = nimbus;
    }

    public Issued issue(Account account) {
        Instant now = clock.instant();
        Instant exp = now.plus(properties.jwt().ttl());
        JwtClaimsSet claims = JwtClaimsSet.builder()
                .issuer(properties.jwt().issuer())
                .subject(account.getId().toString())
                .issuedAt(now)
                .expiresAt(exp)
                .id(UUID.randomUUID().toString())
                .claim("tv", account.getTokenVersion())
                .build();
        String token = encoder.encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims)).getTokenValue();
        return new Issued(token, exp, properties.jwt().ttl().toSeconds());
    }

    public Verified verify(String token) {
        try {
            Jwt jwt = decoder.decode(token);
            Number tv = jwt.getClaim("tv");
            return new Verified(UUID.fromString(jwt.getSubject()), tv == null ? -1 : tv.intValue());
        } catch (JwtException | IllegalArgumentException ex) {
            boolean expired = ex.getMessage() != null && ex.getMessage().contains("expired");
            throw new InvalidTokenException(expired, ex);
        }
    }

    public Optional<Verified> tryVerify(String token) {
        try {
            return Optional.of(verify(token));
        } catch (InvalidTokenException ex) {
            return Optional.empty();
        }
    }
}
