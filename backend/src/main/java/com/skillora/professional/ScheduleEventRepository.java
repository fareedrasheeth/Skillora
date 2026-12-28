package com.skillora.professional;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ScheduleEventRepository extends JpaRepository<ScheduleEvent, String> {
    List<ScheduleEvent> findByProfessionalAccountIdOrderByDayOfWeekAscStartMinutesAscIdAsc(UUID accountId);
    Optional<ScheduleEvent> findByIdAndProfessionalAccountId(String id, UUID accountId);
    boolean existsByIdAndProfessionalAccountIdAndKind(String id, UUID accountId, String kind);
}
