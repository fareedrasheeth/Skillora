package com.skillora.audit;

import com.skillora.identity.security.CurrentAccounts;
import com.skillora.platform.web.RequestContext;
import java.time.Clock;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

/**
 * Append-only audit writer. Stores actor, time, operation, target, reason and request ID.
 * Never put secrets, passwords, codes or message bodies in {@code details}.
 */
@Service
public class AuditService {

    private final AuditEventRepository repository;
    private final Clock clock;

    public AuditService(AuditEventRepository repository, Clock clock) {
        this.repository = repository;
        this.clock = clock;
    }

    /** Writes in the caller's transaction, so the audit row commits or rolls back with the audited change. */
    @Transactional
    public void record(AuditEntry entry) {
        write(entry);
    }

    /** Convenience: current actor, given operation and target. */
    @Transactional
    public void record(String operation, String targetType, Object targetId) {
        write(AuditEntry.of(operation).target(targetType, targetId));
    }

    /** Writes in its own transaction, so the row survives a rollback of the caller (e.g. denied/failed attempts). */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordIndependent(AuditEntry entry) {
        write(entry);
    }

    private void write(AuditEntry entry) {
        var actor = entry.actorId() != null ? entry.actorId()
                : CurrentAccounts.current().map(a -> a.id()).orElse(null);
        repository.save(new AuditEvent(actor, entry, RequestContext.currentRequestId(), clock.instant()));
    }
}
