package com.skillora.professional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkOrderRepository extends JpaRepository<WorkOrder, String> {
    Page<WorkOrder> findByProfessionalAccountId(UUID accountId, Pageable pageable);
    Page<WorkOrder> findByProfessionalAccountIdAndStatus(UUID accountId, String status, Pageable pageable);
    List<WorkOrder> findByProfessionalAccountIdAndStatusOrderByCompletedAtDescIdDesc(UUID accountId, String status);
    Optional<WorkOrder> findByIdAndProfessionalAccountId(String id, UUID accountId);
    Optional<WorkOrder> findByBookingIdAndProfessionalAccountId(String bookingId, UUID accountId);
    Optional<WorkOrder> findByConversationId(String conversationId);
}
