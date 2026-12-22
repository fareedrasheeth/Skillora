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
        /** Check ownership, company context and SUPPORT_ATTACHMENT purpose for every file. */
        boolean canUse(UUID accountId, UUID companyId, List<UUID> fileIds);
    }

    void check(TicketRequester actor, TicketCreate request) {
        if (!canActFor(actor, request.companyId())) {
            throw TicketIntakeException.forbidden();
        }
        checkAttachments(actor, request.companyId(), request.fileIds());
    }

    void checkAttachments(TicketRequester actor, UUID companyId, List<UUID> files) {
        if (new HashSet<>(files).size() != files.size()) {
            throw TicketIntakeException.invalid("fileIds", "Select each attachment only once.");
        }
        if (!files.isEmpty() && !uploads
                .map(access -> access.canUse(actor.accountId(), companyId, files)).orElse(false)) {
            throw TicketIntakeException.forbidden();
        }
    }

    boolean canActFor(TicketRequester actor, UUID companyId) {
        if (companyId == null) {
            return actor.canSubmitPersonally();
        }
        return actor.roles().contains("COMPANY") && memberships
                .map(access -> access.canRepresent(actor.accountId(), companyId)).orElse(false);
    }
}
