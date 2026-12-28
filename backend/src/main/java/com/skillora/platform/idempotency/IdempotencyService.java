package com.skillora.platform.idempotency;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.skillora.platform.config.SkilloraProperties;
import com.skillora.platform.web.ApiException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.regex.Pattern;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Idempotency-Key handling for retry-sensitive creates. Scope = acting account (or "anonymous"),
 * operation name and key. A retry with the same key and request returns the stored first result;
 * the same key with a different request is rejected with 409 IDEMPOTENCY_KEY_REUSED; a concurrent
 * duplicate while the first is running gets 409 IDEMPOTENCY_IN_PROGRESS.
 *
 * <p>Usage inside a service method: {@code idempotency.execute(account.id().toString(), "quote-create", key,
 * IdempotencyService.fingerprint(request), QuoteView.class, () -> createQuote(...))}. The result type must be
 * JSON serialisable (a DTO). A null/blank key simply runs the action. The claim is committed in its own
 * transaction; the result is stored in the caller's transaction so it commits atomically with the change.
 */
@Service
public class IdempotencyService {

    public static final String ANONYMOUS_SCOPE = "anonymous";
    private static final Pattern KEY = Pattern.compile("^[A-Za-z0-9._:-]{8,128}$");

    private final JdbcTemplate jdbc;
    private final TransactionTemplate newTx;
    private final ObjectMapper mapper;
    private final Clock clock;
    private final SkilloraProperties props;

    public IdempotencyService(JdbcTemplate jdbc, PlatformTransactionManager tm, ObjectMapper mapper, Clock clock,
                              SkilloraProperties props) {
        this.jdbc = jdbc;
        this.newTx = new TransactionTemplate(tm);
        this.newTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
        this.mapper = mapper;
        this.clock = clock;
        this.props = props;
    }

    /** Stable hash of the request parts that define "the same request". */
    public static String fingerprint(ObjectMapper mapper, Object... parts) {
        try {
            return sha256(mapper.writeValueAsString(parts));
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
    }

    public String fingerprint(Object... parts) {
        return fingerprint(mapper, parts);
    }

    public <T> T execute(String scope, String operation, String key, String requestHash, Class<T> type, Supplier<T> action) {
        if (key == null || key.isBlank()) {
            return action.get();
        }
        if (!KEY.matcher(key).matches()) {
            throw ApiException.validation("Idempotency-Key", "Use 8-128 letters, digits, dot, dash, underscore or colon.");
        }
        for (int attempt = 0; attempt < 3; attempt++) {
            UUID id = tryClaim(scope, operation, key, requestHash);
            if (id != null) {
                return runClaimed(id, type, action);
            }
            Row existing = find(scope, operation, key);
            if (existing == null) {
                continue; // released between claim and lookup; retry
            }
            Instant now = clock.instant();
            boolean abandoned = "IN_PROGRESS".equals(existing.status)
                    && existing.createdAt.plus(props.idempotency().inProgressTimeout()).isBefore(now);
            if (existing.expiresAt.isBefore(now) || abandoned) {
                delete(existing.id);
                continue;
            }
            if (!existing.requestHash.equals(requestHash)) {
                throw ApiException.conflict("IDEMPOTENCY_KEY_REUSED",
                        "This Idempotency-Key was already used with a different request.");
            }
            if ("COMPLETED".equals(existing.status)) {
                try {
                    return mapper.readValue(existing.responseJson, type);
                } catch (JsonProcessingException e) {
                    throw new IllegalStateException("Stored idempotent response is unreadable", e);
                }
            }
            throw ApiException.conflict("IDEMPOTENCY_IN_PROGRESS", "The original request is still being processed. Retry shortly.");
        }
        throw ApiException.conflict("IDEMPOTENCY_IN_PROGRESS", "The original request is still being processed. Retry shortly.");
    }

    private <T> T runClaimed(UUID id, Class<T> type, Supplier<T> action) {
        T result;
        try {
            result = action.get();
        } catch (RuntimeException | Error ex) {
            delete(id); // failed attempts do not poison the key; no lock is held yet
            throw ex;
        }
        try {
            // Runs in the caller's transaction (JdbcTemplate shares the DataSource transaction).
            jdbc.update("UPDATE idempotency_key SET status = 'COMPLETED', response_json = ? WHERE id = ?",
                    mapper.writeValueAsString(result), id);
        } catch (JsonProcessingException e) {
            throw new IllegalStateException(e);
        }
        return result;
    }

    private UUID tryClaim(String scope, String operation, String key, String hash) {
        UUID id = UUID.randomUUID();
        Instant now = clock.instant();
        try {
            newTx.executeWithoutResult(s -> jdbc.update(
                    "INSERT INTO idempotency_key (id, scope, operation, idem_key, request_hash, status, created_at, expires_at) "
                            + "VALUES (?, ?, ?, ?, ?, 'IN_PROGRESS', ?, ?)",
                    id, scope, operation, key, hash, Timestamp.from(now), Timestamp.from(now.plus(props.idempotency().ttl()))));
            return id;
        } catch (DataIntegrityViolationException dup) {
            return null;
        }
    }

    private void delete(UUID id) {
        newTx.executeWithoutResult(s -> jdbc.update("DELETE FROM idempotency_key WHERE id = ?", id));
    }

    private Row find(String scope, String operation, String key) {
        List<Row> rows = jdbc.query(
                "SELECT id, request_hash, status, response_json, created_at, expires_at FROM idempotency_key "
                        + "WHERE scope = ? AND operation = ? AND idem_key = ?",
                (rs, i) -> new Row(rs.getObject("id", UUID.class), rs.getString("request_hash"), rs.getString("status"),
                        rs.getString("response_json"), rs.getTimestamp("created_at").toInstant(),
                        rs.getTimestamp("expires_at").toInstant()),
                scope, operation, key);
        return rows.isEmpty() ? null : rows.get(0);
    }

    private record Row(UUID id, String requestHash, String status, String responseJson, Instant createdAt, Instant expiresAt) {}

    public static String sha256(String text) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(text.getBytes(StandardCharsets.UTF_8)));
        } catch (java.security.NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }
}
