package lk.skillora.support.ticket;

import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface TicketRepository extends Repository<SupportTicket, UUID>, JpaSpecificationExecutor<SupportTicket> {

    Optional<SupportTicket> findById(UUID id);

    @Query(value = """
            SELECT t.* FROM support_ticket t
            JOIN conversation c ON c.id = t.conversation_id
            JOIN conversation_participant p ON p.conversation_id = c.id
            WHERE t.id = :ticketId AND c.purpose = 'SUPPORT' AND p.account_id = :accountId
              AND (p.account_id = t.creator_account_id OR p.account_id = t.assigned_officer_id)
            """, nativeQuery = true)
    Optional<SupportTicket> findForParticipant(UUID ticketId, UUID accountId);

    @Query("""
            select distinct t.creatorCompanyId from SupportTicket t
            where t.creatorAccountId = :creatorId and t.creatorCompanyId is not null
            """)
    List<UUID> findCompanyIdsByCreator(UUID creatorId);
}
