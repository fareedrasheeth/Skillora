package com.skillora.platform.config;

import java.time.Duration;
import java.util.List;
import java.util.Set;
import org.springframework.boot.context.properties.ConfigurationProperties;

/** Typed view of the {@code skillora.*} configuration. */
@ConfigurationProperties(prefix = "skillora")
public record SkilloraProperties(
        String apiPrefix,
        Jwt jwt,
        Auth auth,
        Files files,
        Idempotency idempotency,
        Cors cors,
        Mail mail,
        Identity identity,
        Recommendations recommendations) {

    public record Jwt(String secret, String issuer, Duration ttl) {}

    public record Auth(Duration codeTtl, Duration resetTtl, int maxCodeAttempts, int maxFailedLogins,
                       Duration lockDuration, Set<String> publicRegistrationRoles) {}

    public record Files(String storageDir, long maxSizeBytes, int maxFilesPerRequest) {}

    public record Idempotency(Duration ttl, Duration inProgressTimeout) {}

    public record Cors(List<String> allowedOrigins) {}

    public record Mail(boolean logCodes) {}

    public record Identity(boolean minimalProfessionalProfile) {}

    public record Recommendations(boolean enabled, boolean vacancyMatchesEnabled, boolean skillGapsEnabled,
                                  boolean trainingEnabled) {}
}
