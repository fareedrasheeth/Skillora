package com.skillora.identity;

import com.skillora.platform.idempotency.IdempotencyService;
import java.util.List;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/support/suspension-appeals")
public class SuspensionAppealController {

    public record AppealRequest(String email, String suspensionRef, String grounds, List<String> fileIds) {}

    private final AuthService auth;
    private final IdempotencyService idempotency;

    public SuspensionAppealController(AuthService auth, IdempotencyService idempotency) {
        this.auth = auth;
        this.idempotency = idempotency;
    }

    @PostMapping
    public ResponseEntity<AuthService.AppealResult> submit(
            @RequestBody AppealRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        AuthService.AppealResult result = idempotency.execute(
                IdempotencyService.ANONYMOUS_SCOPE,
                "suspension-appeal",
                key,
                idempotency.fingerprint(AuthService.normalizeEmail(req.email()), req.suspensionRef(), req.grounds(), req.fileIds()),
                AuthService.AppealResult.class,
                () -> auth.submitSuspensionAppeal(new AuthService.AppealCommand(
                        req.email(), req.suspensionRef(), req.grounds(), req.fileIds())));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }
}
