package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;

@Entity
@Table(name = "ticket_category")
public class TicketCategory {
    @Id
    private String id;
    @Column(nullable = false)
    private String name;
    @Column(nullable = false)
    private boolean active;

    protected TicketCategory() {}

    public String getId() { return id; }
    public String getName() { return name; }
    public boolean isActive() { return active; }
}
