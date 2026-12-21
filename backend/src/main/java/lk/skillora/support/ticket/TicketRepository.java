package lk.skillora.support.ticket;

import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

interface TicketRepository extends Repository<SupportTicket, UUID>, JpaSpecificationExecutor<SupportTicket> {

    Optional<SupportTicket> findById(UUID id);

    @Query("""
            select distinct t.creatorCompanyId from SupportTicket t
            where t.creatorAccountId = :creatorId and t.creatorCompanyId is not null
            """)
    List<UUID> findCompanyIdsByCreator(UUID creatorId);
}
