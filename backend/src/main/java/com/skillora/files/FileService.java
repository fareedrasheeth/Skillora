package com.skillora.files;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.config.SkilloraProperties;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.ApiException;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.Collection;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

/**
 * Protected file service. Uploads are validated (purpose, role, type by content sniffing, size) and stored
 * outside any public path. Downloads are authorised: the owner, or whoever the parent record's
 * {@link FileAccessPolicy} allows. Anything not visible to the caller is a 404.
 */
@Service
public class FileService {

    public static final Set<String> ALLOWED_TYPES = Set.of("image/jpeg", "image/png", "image/webp", "application/pdf");

    private final FileAssetRepository repository;
    private final FileStorage storage;
    private final AuditService audit;
    private final Clock clock;
    private final SkilloraProperties props;
    private final Map<String, FileAccessPolicy> policies;

    public FileService(FileAssetRepository repository, FileStorage storage, AuditService audit, Clock clock,
                       SkilloraProperties props, List<FileAccessPolicy> policies) {
        this.repository = repository;
        this.storage = storage;
        this.audit = audit;
        this.clock = clock;
        this.props = props;
        this.policies = policies.stream().collect(Collectors.toMap(FileAccessPolicy::parentType, Function.identity()));
    }

    /** Parsed, validated upload part. */
    public record Incoming(String name, byte[] bytes, String contentType) {}

    /** Reads and pre-validates multipart parts (empty parts are rejected). */
    public List<Incoming> read(List<MultipartFile> parts) {
        if (parts == null || parts.stream().allMatch(p -> p == null || p.isEmpty())) {
            throw ApiException.badRequest("NO_FILES_SELECTED", "At least one file is required for upload.");
        }
        if (parts.size() > props.files().maxFilesPerRequest()) {
            throw ApiException.badRequest("TOO_MANY_FILES", "At most " + props.files().maxFilesPerRequest() + " files per upload.");
        }
        List<Incoming> result = new ArrayList<>();
        for (MultipartFile p : parts) {
            if (p == null || p.isEmpty()) {
                throw ApiException.badRequest("INVALID_UPLOAD_FILE", "An uploaded file is empty.");
            }
            if (p.getSize() > props.files().maxSizeBytes()) {
                throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "File exceeds the size limit.");
            }
            try {
                result.add(new Incoming(p.getOriginalFilename(), p.getBytes(), p.getContentType()));
            } catch (IOException e) {
                throw ApiException.badRequest("INVALID_UPLOAD_FILE", "The file could not be read.");
            }
        }
        return result;
    }

    @Transactional
    public List<FileAsset> upload(CurrentAccount account, String purposeValue, List<Incoming> incoming) {
        FilePurpose purpose = FilePurpose.parse(purposeValue);
        if (purpose == null) {
            throw ApiException.badRequest("INVALID_FILE_PURPOSE", "A valid upload purpose is required.");
        }
        if (!purpose.allowsAnyRole(account.roles())) {
            throw ApiException.forbidden("FORBIDDEN", "You may not upload files for this purpose.");
        }
        record Checked(Incoming in, String type) {}
        List<Checked> checked = new ArrayList<>();
        for (Incoming in : incoming) {
            String declared = normalizeType(in.contentType());
            String sniffed = sniff(in.bytes());
            if (!ALLOWED_TYPES.contains(declared) || sniffed == null || !sniffed.equals(declared)) {
                throw ApiException.badRequest("UNSUPPORTED_FILE_TYPE", "Only JPEG, PNG, WebP and PDF files are accepted.");
            }
            if (in.bytes().length > props.files().maxSizeBytes()) {
                throw new ApiException(HttpStatus.PAYLOAD_TOO_LARGE, "FILE_TOO_LARGE", "File exceeds the size limit.");
            }
            checked.add(new Checked(in, sniffed));
        }
        List<String> storedKeys = new ArrayList<>();
        List<FileAsset> saved = new ArrayList<>();
        try {
            for (Checked c : checked) {
                UUID id = UUID.randomUUID();
                var now = clock.instant();
                var day = now.atZone(ZoneOffset.UTC);
                String key = "%04d/%02d/%s".formatted(day.getYear(), day.getMonthValue(), id);
                storage.store(key, new ByteArrayInputStream(c.in().bytes()));
                storedKeys.add(key);
                FileAsset asset = new FileAsset(id, account.id(), purpose, safeName(c.in().name(), c.type()), c.type(),
                        c.in().bytes().length, IdempotencyService.sha256(new String(c.in().bytes(), StandardCharsets.ISO_8859_1)),
                        key, now);
                saved.add(repository.save(asset));
                audit.record(AuditEntry.of("FILE_UPLOADED").target("file", id).details("purpose=" + purpose));
            }
        } catch (IOException | RuntimeException e) {
            storedKeys.forEach(storage::delete);
            if (e instanceof RuntimeException re) throw re;
            throw new IllegalStateException("File storage failed", e);
        }
        return saved;
    }

    /** Metadata of a file the caller may read; otherwise 404. */
    @Transactional(readOnly = true)
    public FileAsset getReadable(UUID id, CurrentAccount account) {
        FileAsset asset = repository.findById(id).orElseThrow(ApiException::notFound);
        if (!canRead(asset, account)) {
            throw ApiException.notFound();
        }
        return asset;
    }

    public Resource content(FileAsset asset) {
        Resource r = storage.load(asset.getStorageKey());
        if (!r.exists()) throw ApiException.notFound();
        return r;
    }

    public boolean canRead(FileAsset asset, CurrentAccount account) {
        if (asset.getOwnerAccountId().equals(account.id())) return true;
        if (asset.getParentType() == null) return false;
        FileAccessPolicy policy = policies.get(asset.getParentType());
        return policy != null && policy.canRead(asset.getParentId(), account);
    }

    /**
     * Links uploaded files to a business record. Files must have been uploaded by {@code actor}, with one of
     * {@code allowedPurposes}, and not be attached to a different record. Call inside the module's transaction.
     *
     * @throws ApiException 400 INVALID_FILE_REFERENCE (field {@code fileIds}) otherwise
     */
    @Transactional
    public List<FileAsset> attach(Collection<UUID> fileIds, String parentType, Object parentId, CurrentAccount actor,
                                  Set<FilePurpose> allowedPurposes) {
        Set<UUID> ids = new LinkedHashSet<>(fileIds == null ? List.of() : fileIds);
        if (ids.isEmpty()) return List.of();
        String pid = parentId.toString();
        Map<UUID, FileAsset> found = repository.findByIdIn(ids).stream().collect(Collectors.toMap(FileAsset::getId, Function.identity()));
        for (UUID id : ids) {
            FileAsset f = found.get(id);
            boolean ok = f != null && f.getOwnerAccountId().equals(actor.id()) && allowedPurposes.contains(f.getPurpose())
                    && (!f.isAttached() || (parentType.equals(f.getParentType()) && pid.equals(f.getParentId())));
            if (!ok) {
                throw ApiException.validation("fileIds", "One or more files are unknown or not allowed here.");
            }
        }
        List<FileAsset> result = new ArrayList<>();
        for (UUID id : ids) {
            FileAsset f = found.get(id);
            f.attachTo(parentType, pid);
            result.add(f);
        }
        return result;
    }

    /** Files attached to a record (for module read models; authorise the parent record first). */
    @Transactional(readOnly = true)
    public List<FileAsset> attachedTo(String parentType, Object parentId) {
        return repository.findByParentTypeAndParentId(parentType, parentId.toString());
    }

    public Optional<FileAsset> find(UUID id) {
        return repository.findById(id);
    }

    static String normalizeType(String type) {
        if (type == null) return "";
        String t = type.toLowerCase().split(";")[0].trim();
        return t.equals("image/jpg") ? "image/jpeg" : t;
    }

    /** Detects the real type from magic bytes. */
    static String sniff(byte[] b) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) return "image/jpeg";
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 'P' && b[2] == 'N' && b[3] == 'G') return "image/png";
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') return "image/webp";
        if (b.length >= 5 && b[0] == '%' && b[1] == 'P' && b[2] == 'D' && b[3] == 'F' && b[4] == '-') return "application/pdf";
        return null;
    }

    static String safeName(String original, String type) {
        String ext = switch (type) {
            case "image/jpeg" -> ".jpg";
            case "image/png" -> ".png";
            case "image/webp" -> ".webp";
            default -> ".pdf";
        };
        String name = original == null ? "" : original.replace('\\', '/');
        name = name.substring(name.lastIndexOf('/') + 1).replaceAll("[^A-Za-z0-9._ -]", "_").trim();
        if (name.isEmpty() || name.startsWith(".")) name = "upload" + ext;
        return name.length() > 100 ? name.substring(0, 100) : name;
    }
}
