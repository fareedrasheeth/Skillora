package com.skillora.support;

import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;

public interface SupportTicketEventRepository extends JpaRepository<SupportTicketEvent, UUID> {}
