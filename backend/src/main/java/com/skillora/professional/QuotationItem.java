package com.skillora.professional;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import java.util.UUID;

@Entity
@Table(name = "quotation_item")
public class QuotationItem {
    @Id
    private UUID id;
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "quotation_id", nullable = false)
    private Quotation quotation;
    @Column(nullable = false)
    private String description;
    @Column(nullable = false)
    private long amount;
    @Column(name = "display_order", nullable = false)
    private int displayOrder;

    protected QuotationItem() {}

    public QuotationItem(Quotation quotation, String description, long amount, int displayOrder) {
        this.id = UUID.randomUUID();
        this.quotation = quotation;
        this.description = description;
        this.amount = amount;
        this.displayOrder = displayOrder;
    }

    public UUID getId() { return id; }
    public Quotation getQuotation() { return quotation; }
    public String getDescription() { return description; }
    public long getAmount() { return amount; }
    public int getDisplayOrder() { return displayOrder; }
}
