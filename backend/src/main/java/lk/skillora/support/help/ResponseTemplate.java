package lk.skillora.support.help;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import lk.skillora.support.ticket.TicketCategory;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "response_template")
public class ResponseTemplate {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private TicketCategory category;

    @Column(nullable = false)
    private UUID managedByAccountId;

    @Column(nullable = false)
    private String title;

    @Column(nullable = false)
    private String body;

    private boolean active;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected ResponseTemplate() {
    }

    public ResponseTemplate(UUID managerId, TicketCategory category, String title, String body, boolean active) {
        update(managerId, category, title, body, active);
    }

    void update(UUID managerId, TicketCategory category, String title, String body, boolean active) {
        this.managedByAccountId = managerId;
        this.category = category;
        this.title = title.strip();
        this.body = body.strip();
        this.active = active;
    }

    public UUID getId() {
        return id;
    }

    public TicketCategory getCategory() {
        return category;
    }

    public UUID getManagedByAccountId() {
        return managedByAccountId;
    }

    public String getTitle() {
        return title;
    }

    public String getBody() {
        return body;
    }

    public boolean isActive() {
        return active;
    }

    public long getVersion() {
        return version;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }
}
