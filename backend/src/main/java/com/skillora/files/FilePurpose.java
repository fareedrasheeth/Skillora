package com.skillora.files;

import com.skillora.identity.security.Roles;
import java.util.Set;

/** Upload purposes (match the Android client's FILE_UPLOAD_PURPOSES) and which roles may upload for each. */
public enum FilePurpose {
    SERVICE_REQUEST(Roles.CUSTOMER, Roles.COMPANY),
    WARRANTY_EVIDENCE(Roles.CUSTOMER, Roles.COMPANY),
    DISPUTE_EVIDENCE(Roles.CUSTOMER, Roles.PROFESSIONAL, Roles.COMPANY),
    SUPPORT_ATTACHMENT(Roles.CUSTOMER, Roles.PROFESSIONAL, Roles.COMPANY, Roles.CUSTOMER_SUPPORT_OFFICER, Roles.ADMINISTRATOR),
    SERVICE_CHAT_ATTACHMENT(Roles.CUSTOMER, Roles.PROFESSIONAL),
    PROFESSIONAL_VERIFICATION(Roles.PROFESSIONAL),
    PORTFOLIO_EVIDENCE(Roles.PROFESSIONAL),
    WORK_COMPLETION_EVIDENCE(Roles.PROFESSIONAL);

    private final Set<String> uploaderRoles;

    FilePurpose(String... roles) {
        this.uploaderRoles = Set.of(roles);
    }

    public boolean allowsAnyRole(Set<String> roles) {
        return roles.stream().anyMatch(uploaderRoles::contains);
    }

    public static FilePurpose parse(String value) {
        if (value == null) return null;
        try {
            return valueOf(value.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
