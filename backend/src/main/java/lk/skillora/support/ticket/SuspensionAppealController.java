package lk.skillora.support.ticket;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ModelAttribute;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/support/suspension-appeals")
class SuspensionAppealController {
    private static final String TEXT = "[^\\x00]*";

    record Intake(@Email @NotBlank @Size(max = 254) @Pattern(regexp = TEXT) String email,
                  @NotBlank @Size(max = 200) @Pattern(regexp = "[^\\p{Cntrl}]*") String reference,
                  @NotBlank @Size(max = 10000) @Pattern(regexp = TEXT) String grounds, MultipartFile file) {}

    record Lookup(@NotBlank @Size(max = 100) String code) {}

    private final SuspensionAppeals appeals;

    SuspensionAppealController(SuspensionAppeals appeals) {
        this.appeals = appeals;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    ResponseEntity<Void> submit(@RequestHeader(value = "Idempotency-Key", required = false) String key,
                                @Valid @ModelAttribute Intake intake) {
        if (key == null || key.isBlank() || key.length() > 255) {
            throw TicketIntakeException.invalid("Idempotency-Key", "Supply a valid submission key.");
        }
        appeals.submit(key, intake);
        return ResponseEntity.accepted().cacheControl(CacheControl.noStore()).build();
    }

    @PostMapping("/status")
    ResponseEntity<SuspensionAppeals.Status> status(@Valid @RequestBody Lookup request) {
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(appeals.status(request.code().strip()));
    }
}
