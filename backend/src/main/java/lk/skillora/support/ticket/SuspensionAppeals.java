package lk.skillora.support.ticket;

import com.fasterxml.jackson.annotation.JsonInclude;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.time.Instant;
import java.time.OffsetDateTime;
import java.time.ZoneOffset;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;

@Service
public class SuspensionAppeals {
    private final JdbcTemplate jdbc;
    private final TicketAttachmentService attachments;
    private final TicketIntakeService tickets;
    private final TicketIntakeAccess access;
    private final Duration codeLifetime;

    SuspensionAppeals(JdbcTemplate jdbc, TicketAttachmentService attachments, TicketIntakeService tickets,
                      TicketIntakeAccess access,
                      @Value("${support.appeals.code-lifetime:7d}") Duration codeLifetime) {
        this.jdbc = jdbc;
        this.attachments = attachments;
        this.tickets = tickets;
        this.access = access;
        this.codeLifetime = codeLifetime;
    }

    @Transactional
    void submit(String key, SuspensionAppealController.Intake input) {
        var file = input.file() == null ? null : attachments.validate(input.file());
        // Do not look up accounts or expose whether the reference exists to an unauthenticated caller.
        jdbc.update("""
                INSERT INTO support_suspension_appeal
                    (id, request_key, email, suspension_reference, grounds, file_name, content_type, evidence)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?) ON CONFLICT DO NOTHING
                """, UUID.randomUUID(), key, input.email().strip(), input.reference().strip(), input.grounds().strip(),
                file == null ? null : file.name(), file == null ? null : file.type(), file == null ? null : file.content());
    }

    public record Pending(UUID id, String email, String reference, Instant submittedAt) {}

    /** Internal identity integration only. The public form has no list or account lookup. */
    @Transactional(readOnly = true)
    public List<Pending> pending(int page, int size) {
        if (page < 0 || size < 1 || size > 100 || (long) page * size > Integer.MAX_VALUE) {
            throw new IllegalArgumentException("Invalid appeal page.");
        }
        return jdbc.query("""
                SELECT id, email, suspension_reference, submitted_at FROM support_suspension_appeal
                WHERE ticket_id IS NULL ORDER BY submitted_at, id LIMIT ? OFFSET ?
                """, (row, index) -> new Pending(row.getObject("id", UUID.class), row.getString("email"),
                row.getString("suspension_reference"), row.getTimestamp("submitted_at").toInstant()), size, page * size);
    }

    public record VerifiedOwner(UUID accountId, List<String> roles, UUID companyId, String email,
                                String suspensionReference, UUID verifiedBy) {}

    private record Submission(String email, String reference, String grounds, TicketAttachmentService.ValidatedFile file) {}

    /**
     * Called by Administration after independent ownership and suspension verification.
     * Deliver the returned code only via the verified contact channel. Never bind this method to public input.
     */
    @Transactional
    public String confirm(UUID id, VerifiedOwner owner) {
        Submission submission = jdbc.query("""
                SELECT email, suspension_reference, grounds, file_name, content_type, evidence
                FROM support_suspension_appeal WHERE id = ? AND ticket_id IS NULL FOR UPDATE
                """, (row, index) -> new Submission(row.getString("email"), row.getString("suspension_reference"),
                row.getString("grounds"), row.getString("file_name") == null ? null :
                new TicketAttachmentService.ValidatedFile(row.getString("file_name"),
                        row.getString("content_type"), row.getBytes("evidence"))), id)
                .stream().findFirst().orElseThrow(SuspensionAppeals::unavailable);
        if (owner == null || owner.accountId() == null || owner.verifiedBy() == null || owner.roles() == null
                || !submission.email().equalsIgnoreCase(owner.email())
                || !submission.reference().equals(owner.suspensionReference())) {
            throw unavailable();
        }

        TicketRequester actor = new TicketRequester(owner.accountId(), owner.roles());
        UUID category = jdbc.queryForObject("""
                SELECT id FROM ticket_category WHERE normalized_name = 'account and profile' AND active
                """, UUID.class);
        List<UUID> files = submission.file() == null ? List.of() : List.of(
                attachments.storeVerified(actor, owner.companyId(), null, submission.file()).id());
        var request = new TicketCreate("Suspension appeal", "Suspension reference " + submission.reference()
                + "\n\n" + submission.grounds(), category, owner.companyId(), files);
        CreatedTicket ticket = tickets.create(actor, "appeal-" + id, request);
        String code = UUID.randomUUID().toString();
        jdbc.update("""
                UPDATE support_suspension_appeal SET ticket_id = ?, verified_by = ?, verified_at = CURRENT_TIMESTAMP,
                    status_digest = ?, expires_at = ?, file_name = NULL, content_type = NULL, evidence = NULL
                WHERE id = ?
                """, ticket.id(), owner.verifiedBy(), digest(code), OffsetDateTime.now(ZoneOffset.UTC).plus(codeLifetime), id);
        return code;
    }

    @JsonInclude(JsonInclude.Include.NON_NULL)
    record Status(String ticketStatus, String referralState, String approvedUpdate) {}

    @Transactional(readOnly = true)
    Status status(String code) {
        return jdbc.query("""
                SELECT t.status, t.creator_company_id, t.creator_account_id, r.state, r.approved_update
                FROM support_suspension_appeal a
                JOIN support_ticket t ON t.id = a.ticket_id
                LEFT JOIN ticket_referral r ON r.ticket_id = t.id AND r.case_type = 'SUSPENSION_APPEAL'
                WHERE a.status_digest = ? AND a.expires_at > CURRENT_TIMESTAMP
                ORDER BY r.ticket_version DESC LIMIT 1
                """, (row, index) -> {
            UUID company = row.getObject("creator_company_id", UUID.class);
            if (company != null && !access.canRepresent(row.getObject("creator_account_id", UUID.class), company)) {
                throw unavailable();
            }
            return new Status(row.getString("status"), row.getString("state"), row.getString("approved_update"));
        }, digest(code)).stream().findFirst().orElseThrow(SuspensionAppeals::unavailable);
    }

    private static String digest(String code) {
        try {
            return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(code.getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException impossible) {
            throw new IllegalStateException(impossible);
        }
    }

    private static TicketIntakeException unavailable() {
        return new TicketIntakeException(HttpStatus.NOT_FOUND, "APPEAL_UNAVAILABLE",
                "This appeal code is invalid or expired.");
    }
}
