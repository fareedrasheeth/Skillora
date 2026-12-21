package lk.skillora.support.ticket;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import jakarta.persistence.Version;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "support_ticket")
public class SupportTicket {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, updatable = false)
    private UUID creatorAccountId;

    @Column(updatable = false)
    private UUID creatorCompanyId;

    private UUID assignedOfficerId;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "category_id")
    private TicketCategory category;

    @Column(nullable = false, unique = true, updatable = false)
    private UUID conversationId;

    @Column(nullable = false)
    private String subject;

    @Column(nullable = false)
    private String description;

    @Enumerated(EnumType.STRING)
    private TicketPriority priority = TicketPriority.DEFAULT;

    @Enumerated(EnumType.STRING)
    private TicketStatus status = TicketStatus.INITIAL;

    private String resolutionSummary;

    @Version
    private long version;

    @CreationTimestamp
    private Instant createdAt;

    @UpdateTimestamp
    private Instant updatedAt;

    protected SupportTicket() {
    }

    public SupportTicket(UUID creatorAccountId, UUID creatorCompanyId, TicketCategory category,
                         UUID conversationId, String subject, String description) {
        this.creatorAccountId = creatorAccountId;
        this.creatorCompanyId = creatorCompanyId;
        this.category = category;
        this.conversationId = conversationId;
        this.subject = subject;
        this.description = description;
    }

    boolean tryAssign(UUID officerId, long expectedVersion) {
        if (version != expectedVersion || officerId.equals(assignedOfficerId)) {
            return false;
        }
        if (assignedOfficerId == null) {
            if (!status.canMoveTo(TicketStatus.ASSIGNED)) {
                return false;
            }
            status = TicketStatus.ASSIGNED;
        } else if (status == TicketStatus.OPEN || status == TicketStatus.RESOLVED || status == TicketStatus.CLOSED) {
            return false;
        }
        // Transferring active work preserves its current lifecycle state.
        assignedOfficerId = officerId;
        return true;
    }

    void transitionTo(TicketStatus next, String resolution) {
        if (next == TicketStatus.RESOLVED) {
            resolutionSummary = resolution;
        } else if (next == TicketStatus.IN_PROGRESS) {
            resolutionSummary = null;
        }
        status = next;
    }

    void triage(TicketPriority priority, TicketCategory category) {
        this.priority = priority;
        this.category = category;
    }

    public UUID getId() {
        return id;
    }

    public UUID getCreatorAccountId() {
        return creatorAccountId;
    }

    public UUID getCreatorCompanyId() {
        return creatorCompanyId;
    }

    public UUID getAssignedOfficerId() {
        return assignedOfficerId;
    }

    public TicketCategory getCategory() {
        return category;
    }

    public UUID getConversationId() {
        return conversationId;
    }

    public String getSubject() {
        return subject;
    }

    public String getDescription() {
        return description;
    }

    public TicketPriority getPriority() {
        return priority;
    }

    public TicketStatus getStatus() {
        return status;
    }

    public String getResolutionSummary() {
        return resolutionSummary;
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
