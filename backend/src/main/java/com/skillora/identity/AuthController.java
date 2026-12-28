package com.skillora.identity;

import com.skillora.platform.idempotency.IdempotencyService;
import java.util.Map;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/auth")
public class AuthController {

    public record RegisterRequest(String fullName, String email, String phone, String password, String role,
                                  String trade) {}

    public record VerifyEmailRequest(String email, String code) {}

    public record LoginRequest(String email, String password) {}

    public record PasswordResetRequest(String email) {}

    public record PasswordResetConfirmRequest(String email, String code, String newPassword) {}

    private final AuthService auth;
    private final IdempotencyService idempotency;

    public AuthController(AuthService auth, IdempotencyService idempotency) {
        this.auth = auth;
        this.idempotency = idempotency;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthService.RegisterResult> register(
            @RequestBody RegisterRequest req,
            @RequestHeader(value = "Idempotency-Key", required = false) String key) {
        AuthService.RegisterResult result = idempotency.execute(
                IdempotencyService.ANONYMOUS_SCOPE,
                "auth-register",
                key,
                idempotency.fingerprint(req.fullName(), AuthService.normalizeEmail(req.email()), req.phone(), req.role(), req.trade()),
                AuthService.RegisterResult.class,
                () -> auth.register(new AuthService.RegisterCommand(
                        req.fullName(), req.email(), req.phone(), req.password(), req.role(), req.trade())));
        return ResponseEntity.status(HttpStatus.CREATED).body(result);
    }

    @PostMapping("/verify-email")
    public AuthService.AuthSessionResult verifyEmail(@RequestBody VerifyEmailRequest req) {
        return auth.verifyEmail(req.email(), req.code());
    }

    @PostMapping("/login")
    public AuthService.AuthSessionResult login(@RequestBody LoginRequest req) {
        return auth.login(req.email(), req.password());
    }

    @PostMapping("/password-reset/request")
    public Map<String, Object> requestPasswordReset(@RequestBody PasswordResetRequest req) {
        auth.requestPasswordReset(req.email());
        return Map.of(
                "accepted", true,
                "message", "If an account exists for that email, a reset code has been sent.");
    }

    @PostMapping("/password-reset/confirm")
    public Map<String, Object> confirmPasswordReset(@RequestBody PasswordResetConfirmRequest req) {
        auth.confirmPasswordReset(req.email(), req.code(), req.newPassword());
        return Map.of("reset", true);
    }
}
