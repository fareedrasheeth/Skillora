package com.skillora.support;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.IdClass;
import jakarta.persistence.Table;
import java.io.Serializable;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "support_read_marker")
@IdClass(SupportReadMarker.Key.class)
public class SupportReadMarker {
    public static class Key implements Serializable {
        public UUID ticketId;
        public UUID accountId;
        public Key() {}
        public Key(UUID ticketId, UUID accountId) { this.ticketId = ticketId; this.accountId = accountId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof Key k)) return false;
            return Objects.equals(ticketId, k.ticketId) && Objects.equals(accountId, k.accountId);
        }
        @Override public int hashCode() { return Objects.hash(ticketId, accountId); }
    }

    @Id @Column(name = "ticket_id") private UUID ticketId;
    @Id @Column(name = "account_id") private UUID accountId;
    @Column(name = "through_message_id", nullable = false) private UUID throughMessageId;
    @Column(name = "read_at", nullable = false) private Instant readAt;

    protected SupportReadMarker() {}

    public SupportReadMarker(UUID ticketId, UUID accountId, UUID throughMessageId, Instant readAt) {
        this.ticketId = ticketId;
        this.accountId = accountId;
        this.throughMessageId = throughMessageId;
        this.readAt = readAt;
    }

    public UUID getTicketId() { return ticketId; }
    public UUID getAccountId() { return accountId; }
    public UUID getThroughMessageId() { return throughMessageId; }
    public void setThroughMessageId(UUID throughMessageId) { this.throughMessageId = throughMessageId; }
    public Instant getReadAt() { return readAt; }
    public void setReadAt(Instant readAt) { this.readAt = readAt; }
}
