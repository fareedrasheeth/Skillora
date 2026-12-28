package com.skillora.support;

import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface TicketCategoryRepository extends JpaRepository<TicketCategory, String> {
    List<TicketCategory> findByActiveTrueOrderByNameAsc();
    Optional<TicketCategory> findByNameIgnoreCase(String name);
}
