package com.skillora.files;

import com.skillora.identity.security.CurrentAccount;
import java.util.UUID;

/**
 * Extension point: a module that attaches files to its records registers a bean that decides who may read them.
 * Authorisation of a download is delegated to the parent record, so access follows the business record
 * (e.g. a ticket's participants, a work order's professional and customer).
 */
public interface FileAccessPolicy {

    /** The {@code parentType} string this policy serves, as passed to {@link FileService#attach}. */
    String parentType();

    /** True if {@code account} may read files attached to the parent record {@code parentId}. Never throw 404 here. */
    boolean canRead(String parentId, CurrentAccount account);
}
