package lk.skillora.support.ticket;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Isolation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.util.unit.DataSize;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Instant;
import java.util.Arrays;
import java.util.HexFormat;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;

@Service
class TicketAttachmentService {
    private static final Pattern FILE_NAME = Pattern.compile("[\\p{L}\\p{N}][\\p{L}\\p{M}\\p{N} _().-]{0,149}");
    private final TicketIntakeAccess access;
    private final TicketQueryService queries;
    private final JdbcTemplate jdbc;
    private final DataSize maxSize;

    TicketAttachmentService(TicketIntakeAccess access, TicketQueryService queries, JdbcTemplate jdbc,
                            @Value("${spring.servlet.multipart.max-file-size}") DataSize maxSize) {
        this.access = access;
        this.queries = queries;
        this.jdbc = jdbc;
        this.maxSize = maxSize;
    }

    record Receipt(UUID id, String fileName, String contentType, long size) {
    }

    record Download(String fileName, byte[] content) {
    }

    @Transactional
    public Receipt uploadForIntake(TicketRequester actor, UUID companyId, MultipartFile file) {
        if (!access.canActFor(actor, companyId)) {
            throw TicketIntakeException.forbidden();
        }
        return store(actor, companyId, null, file);
    }

    @Transactional
    public Receipt uploadForMessage(TicketRequester actor, UUID ticketId, MultipartFile file) {
        SupportTicket ticket = queries.conversationTicket(actor, ticketId);
        if (ticket.getStatus() == TicketStatus.RESOLVED || ticket.getStatus() == TicketStatus.CLOSED) {
            throw new TicketIntakeException(HttpStatus.CONFLICT, "INVALID_TICKET_STATE",
                    "Reopen the ticket before uploading a message attachment.");
        }
        return store(actor, ticket.getCreatorCompanyId(), ticketId, file);
    }

    private Receipt store(TicketRequester actor, UUID companyId, UUID ticketId, MultipartFile file) {
        return storeVerified(actor, companyId, ticketId, validate(file));
    }

    record ValidatedFile(String name, String type, byte[] content) {}

    ValidatedFile validate(MultipartFile file) {
        if (file == null || file.isEmpty()) {
            throw TicketIntakeException.invalid("file", "Choose a non-empty file.");
        }
        if (file.getSize() > maxSize.toBytes()) {
            throw new TicketIntakeException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE",
                    "The file exceeds the upload limit.");
        }
        String name = file.getOriginalFilename();
        if (name == null || !FILE_NAME.matcher(name).matches() || !name.contains(".") || name.contains("..")) {
            throw TicketIntakeException.invalid("file", "Use a simple filename of up to 150 characters.");
        }
        byte[] content;
        try {
            content = file.getBytes();
        } catch (IOException e) {
            throw TicketIntakeException.invalid("file", "Could not read the uploaded file.");
        }
        String type = verifiedType(name, file.getContentType(), content);
        return new ValidatedFile(name, type, content);
    }

    Receipt storeVerified(TicketRequester actor, UUID companyId, UUID ticketId, ValidatedFile file) {
        String name = file.name();
        String type = file.type();
        byte[] content = file.content();
        UUID id = UUID.randomUUID();
        jdbc.update("""
                INSERT INTO support_file_asset
                    (id, uploader_account_id, company_id, message_ticket_id, file_name, content_type, content)
                VALUES (?, ?, ?, ?, ?, ?, ?)
                """, id, actor.accountId(), companyId, ticketId, name, type, content);
        return new Receipt(id, name, type, content.length);
    }

    private String verifiedType(String name, String declared, byte[] content) {
        String extension = name.substring(name.lastIndexOf('.') + 1).toLowerCase(Locale.ROOT);
        String type = switch (extension) {
            case "png" -> matchesImage(content, "89504e470d0a1a0a0000000d49484452", "49454e44ae426082")
                    ? "image/png" : null;
            case "jpg", "jpeg" -> matchesImage(content, "ffd8ff", "ffd9") ? "image/jpeg" : null;
            case "pdf" -> matchesPdf(content) ? "application/pdf" : null;
            default -> null;
        };
        if (type == null || !type.equalsIgnoreCase(declared)) {
            throw TicketIntakeException.invalid("file", "Select a matching PNG, JPEG or PDF file.");
        }
        return type;
    }

    private boolean matchesImage(byte[] content, String header, String trailer) {
        byte[] start = HexFormat.of().parseHex(header);
        byte[] end = HexFormat.of().parseHex(trailer);
        return content.length > start.length + end.length
                && Arrays.equals(content, 0, start.length, start, 0, start.length)
                && Arrays.equals(content, content.length - end.length, content.length, end, 0, end.length);
    }

    private boolean matchesPdf(byte[] content) {
        if (content.length < 13) {
            return false;
        }
        int tail = Math.min(content.length, 1024);
        return new String(content, 0, 5, StandardCharsets.US_ASCII).equals("%PDF-")
                && new String(content, content.length - tail, tail, StandardCharsets.US_ASCII)
                        .stripTrailing().endsWith("%%EOF");
    }

    @Transactional(readOnly = true, isolation = Isolation.REPEATABLE_READ)
    public Download download(TicketRequester actor, UUID ticketId, UUID fileId) {
        return linkedFile(queries.conversationTicket(actor, ticketId), fileId);
    }

    // An upload receipt alone grants no access. Require a published link on this ticket.
    private static final String LINKED_FILE = """
                FROM support_file_asset f
                WHERE f.company_id IS NOT DISTINCT FROM ? AND (
                    (f.message_ticket_id IS NULL AND f.uploader_account_id = ? AND EXISTS (
                        SELECT 1 FROM support_ticket_attachment a WHERE a.ticket_id = ? AND a.file_id = f.id
                    )) OR
                    (f.message_ticket_id = ? AND EXISTS (
                        SELECT 1 FROM message_attachment a JOIN message m ON m.id = a.message_id
                        WHERE m.conversation_id = ? AND a.file_id = f.id AND m.sender_account_id = f.uploader_account_id
                    ))
                )
                """;

    record Evidence(UUID id, String fileName, boolean message, Instant createdAt) {}

    TicketQueryService.TicketPage<Evidence> evidence(SupportTicket ticket, int page, int size) {
        Object[] params = {ticket.getCreatorCompanyId(), ticket.getCreatorAccountId(), ticket.getId(),
                ticket.getId(), ticket.getConversationId()};
        long count = jdbc.queryForObject("SELECT COUNT(*) " + LINKED_FILE, Long.class, params);
        var items = jdbc.query("""
                SELECT f.id, f.file_name, f.message_ticket_id IS NOT NULL AS from_message, f.created_at
                """ + LINKED_FILE + " ORDER BY f.created_at DESC, f.id LIMIT ? OFFSET ?",
                (row, index) -> new Evidence(row.getObject("id", UUID.class), row.getString("file_name"),
                        row.getBoolean("from_message"), row.getTimestamp("created_at").toInstant()),
                ticket.getCreatorCompanyId(), ticket.getCreatorAccountId(), ticket.getId(), ticket.getId(),
                ticket.getConversationId(), size, page * size);
        return new TicketQueryService.TicketPage<>(items, page, size, count);
    }

    boolean isLinked(SupportTicket ticket, UUID fileId) {
        return !jdbc.queryForList("SELECT f.id " + LINKED_FILE + " AND f.id = ?", UUID.class,
                ticket.getCreatorCompanyId(), ticket.getCreatorAccountId(), ticket.getId(), ticket.getId(),
                ticket.getConversationId(), fileId).isEmpty();
    }

    Download linkedFile(SupportTicket ticket, UUID fileId) {
        UUID ticketId = ticket.getId();
        return jdbc.query("SELECT f.file_name, f.content " + LINKED_FILE + " AND f.id = ?",
                (row, index) -> new Download(row.getString("file_name"), row.getBytes("content")),
                ticket.getCreatorCompanyId(), ticket.getCreatorAccountId(), ticketId, ticketId,
                ticket.getConversationId(), fileId).stream().findFirst().orElseThrow(() ->
                new TicketIntakeException(HttpStatus.NOT_FOUND, "ATTACHMENT_NOT_FOUND", "Attachment not found."));
    }
}
