package com.skillora.files;

import com.skillora.identity.security.CurrentAccount;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.ApiException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/files")
public class FileController {

    public record FileView(String id, String purpose, String fileName, String contentType, long sizeBytes, Instant createdAt) {
        static FileView of(FileAsset f) {
            return new FileView(f.getId().toString(), f.getPurpose().name(), f.getOriginalName(), f.getContentType(),
                    f.getSizeBytes(), f.getCreatedAt());
        }
    }

    public record FileList(List<FileView> items) {}

    private final FileService files;
    private final IdempotencyService idempotency;

    public FileController(FileService files, IdempotencyService idempotency) {
        this.files = files;
        this.idempotency = idempotency;
    }

    /** Multipart: {@code purpose} + one or more {@code files}. 201 {@code {items:[FileView]}}. Honours Idempotency-Key. */
    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<FileList> upload(CurrentAccount account,
                                           @RequestParam(value = "purpose", required = false) String purpose,
                                           @RequestParam(value = "files", required = false) List<MultipartFile> parts,
                                           @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        if (purpose == null || purpose.isBlank()) {
            throw ApiException.badRequest("INVALID_FILE_PURPOSE", "A valid upload purpose is required.");
        }
        List<FileService.Incoming> incoming = files.read(parts);
        List<String> digests = new ArrayList<>();
        incoming.forEach(i -> digests.add(i.name() + ":" + i.bytes().length + ":"
                + IdempotencyService.sha256(new String(i.bytes(), java.nio.charset.StandardCharsets.ISO_8859_1))));
        FileList result = idempotency.execute(account.id().toString(), "file-upload", key,
                idempotency.fingerprint(purpose, digests), FileList.class,
                () -> new FileList(files.upload(account, purpose, incoming).stream().map(FileView::of).toList()));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @GetMapping("/{id}")
    public FileView metadata(CurrentAccount account, @PathVariable String id) {
        return FileView.of(files.getReadable(parse(id), account));
    }

    @GetMapping("/{id}/content")
    public ResponseEntity<Resource> download(CurrentAccount account, @PathVariable String id) {
        FileAsset asset = files.getReadable(parse(id), account);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(asset.getContentType()))
                .contentLength(asset.getSizeBytes())
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(asset.getOriginalName()).build().toString())
                .header("X-Content-Type-Options", "nosniff")
                .cacheControl(CacheControl.noStore().cachePrivate())
                .body(files.content(asset));
    }

    private static UUID parse(String id) {
        try {
            return UUID.fromString(id);
        } catch (IllegalArgumentException e) {
            throw ApiException.notFound();
        }
    }
}
