package lk.skillora.support.ticket;

import org.springframework.stereotype.Component;

import java.util.HashSet;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Component
public class TicketIntakeAccess {
    private final Optional<CompanyMembership> memberships;
    private final Optional<SupportUploads> uploads;

    TicketIntakeAccess(Optional<CompanyMembership> memberships, Optional<SupportUploads> uploads) {
        this.memberships = memberships;
        this.uploads = uploads;
    }

    public interface CompanyMembership {
        boolean canRepresent(UUID accountId, UUID companyId);
    }

    public interface SupportUploads {
        /** A null ticket ID permits intake uploads only. Message uploads must match their ticket. */
        boolean canUse(UUID accountId, UUID companyId, UUID messageTicketId, List<UUID> fileIds);
    }

    void check(TicketRequester actor, TicketCreate request) {
        if (!canActFor(actor, request.companyId())) {
            throw TicketIntakeException.forbidden();
        }
        checkAttachments(actor, request.companyId(), null, request.fileIds());
    }

    void checkAttachments(TicketRequester actor, UUID companyId, UUID messageTicketId, List<UUID> files) {
        if (new HashSet<>(files).size() != files.size()) {
            throw TicketIntakeException.invalid("fileIds", "Select each attachment only once.");
        }
        if (!files.isEmpty() && !uploads
                .map(access -> access.canUse(actor.accountId(), companyId, messageTicketId, files)).orElse(false)) {
            throw TicketIntakeException.forbidden();
        }
    }

    boolean canActFor(TicketRequester actor, UUID companyId) {
        if (companyId == null) {
            return actor.canSubmitPersonally();
        }
        return actor.roles().contains("COMPANY") && canRepresent(actor.accountId(), companyId);
    }

    boolean canRepresent(UUID accountId, UUID companyId) {
        return memberships.map(access -> access.canRepresent(accountId, companyId)).orElse(false);
    }
}
