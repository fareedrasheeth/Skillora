package com.skillora.professional;

import com.skillora.files.FileAccessPolicy;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.identity.security.Roles;
import org.springframework.stereotype.Component;

/** Allows administrators to review verification documents uploaded by professionals. */
@Component
public class VerificationFileAccessPolicy implements FileAccessPolicy {

    public static final String PARENT_TYPE = "verification_submission";

    @Override
    public String parentType() {
        return PARENT_TYPE;
    }

    @Override
    public boolean canRead(String parentId, CurrentAccount account) {
        return account.hasRole(Roles.ADMINISTRATOR);
    }
}
