package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonCreator;

import java.util.UUID;

/** Administration implements these checks against its case records in the caller's transaction. */
public interface ReferralCases {
    enum Type {
        DISPUTE, FRAUD, WARRANTY, REWORK, VERIFICATION, SUSPENSION_APPEAL, SUSPICIOUS_ACTIVITY, POLICY_VIOLATION;

        @JsonCreator
        public static Type fromName(String name) {
            return valueOf(name);
        }
    }

    record Context(UUID referralId, UUID ticketId, UUID creatorId, UUID companyId, Type type, String reference) {}

    /** Verify actor authority, case type and requester association. Persist the typed case link in Administration. */
    boolean link(UUID actorId, Context context, UUID caseId);

    /** Return only an authorised final disposition or return. A pending intake may be returned without a case. */
    Disposition recordedDisposition(UUID adminId, Context context, UUID caseId);

    record Disposition(String approvedUpdate) {}
}
