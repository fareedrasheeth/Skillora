package com.skillora.support;

import com.skillora.files.FileAccessPolicy;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.identity.security.Roles;
import java.util.UUID;
import org.springframework.stereotype.Component;

@Component
public class SupportTicketFileAccessPolicy implements FileAccessPolicy {

    public static final String PARENT_TYPE = "support_ticket";

    private final SupportTicketRepository tickets;

    public SupportTicketFileAccessPolicy(SupportTicketRepository tickets) {
        this.tickets = tickets;
    }

    @Override
    public String parentType() {
        return PARENT_TYPE;
    }

    @Override
    public boolean canRead(String parentId, CurrentAccount account) {
        if (account.hasRole(Roles.CUSTOMER_SUPPORT_OFFICER) || account.hasRole(Roles.ADMINISTRATOR)) {
            return true;
        }
        try {
            UUID id = UUID.fromString(parentId);
            return tickets.findByIdAndRequesterAccountId(id, account.id()).isPresent();
        } catch (IllegalArgumentException ex) {
            return false;
        }
    }
}
