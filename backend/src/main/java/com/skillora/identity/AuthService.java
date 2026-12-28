package com.skillora.identity;

import com.skillora.audit.AuditEntry;
import com.skillora.audit.AuditService;
import com.skillora.identity.mail.MailGateway;
import com.skillora.identity.security.JwtService;
import com.skillora.identity.security.Roles;
import com.skillora.platform.config.SkilloraProperties;
import com.skillora.platform.idempotency.IdempotencyService;
import com.skillora.platform.web.ApiException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionTemplate;

/**
 * Public authentication lifecycle: registration, email verification, sign-in with lockout & suspension checks,
 * password recovery (with token revocation), and suspension appeals.
 */
@Service
public class AuthService {

    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern SIX_DIGITS = Pattern.compile("^\\d{6}$");
    private static final SecureRandom RANDOM = new SecureRandom();

    public record RegisterCommand(String fullName, String email, String phone, String password, String role,
                                  String trade) {}

    public record RegisterResult(String accountId, String email, String fullName, String status,
                                 boolean emailVerificationRequired) {}

    public record AccountSummary(String id, String email, String fullName, String phone, String trade,
                                 String location, String experience, Set<String> roles, String status) {
        public static AccountSummary of(Account a) {
            return new AccountSummary(
                    a.getId().toString(),
                    a.getEmail(),
                    a.getFullName(),
                    a.getPhone(),
                    a.getTrade(),
                    a.getLocation(),
                    a.getExperience(),
                    Set.copyOf(a.getRoles()),
                    a.getStatus().name());
        }
    }

    public record AuthSessionResult(String accessToken, String tokenType, long expiresIn, Instant expiresAt,
                                    AccountSummary professional) {}

    public record AppealCommand(String email, String suspensionRef, String grounds, List<String> fileIds) {}

    public record AppealResult(String id, String suspensionRef, String status, Instant createdAt) {}

    private final AccountRepository accounts;
    private final AccountCodeRepository codes;
    private final SuspensionAppealRepository appeals;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final MailGateway mailGateway;
    private final AuditService audit;
    private final SkilloraProperties props;
    private final Clock clock;
    private final TransactionTemplate newTx;

    public AuthService(AccountRepository accounts, AccountCodeRepository codes, SuspensionAppealRepository appeals,
                       PasswordEncoder passwordEncoder, JwtService jwtService, MailGateway mailGateway,
                       AuditService audit, SkilloraProperties props, Clock clock, PlatformTransactionManager tm) {
        this.accounts = accounts;
        this.codes = codes;
        this.appeals = appeals;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mailGateway = mailGateway;
        this.audit = audit;
        this.props = props;
        this.clock = clock;
        this.newTx = new TransactionTemplate(tm);
        this.newTx.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);
    }

    @Transactional
    public RegisterResult register(RegisterCommand cmd) {
        String fullName = trim(cmd.fullName());
        String email = normalizeEmail(cmd.email());
        String phone = trim(cmd.phone());
        String trade = trim(cmd.trade());
        String role = trim(cmd.role()).isEmpty() ? Roles.PROFESSIONAL : trim(cmd.role()).toUpperCase(Locale.ROOT);

        Map<String, String> errors = new LinkedHashMap<>();
        if (fullName.isEmpty()) errors.put("fullName", "Enter your full name.");
        if (!EMAIL.matcher(email).matches()) errors.put("email", "Enter a valid email address.");
        if (cmd.password() == null || cmd.password().length() < 8) {
            errors.put("password", "Use a password of at least 8 characters.");
        }
        if (!errors.isEmpty()) {
            throw ApiException.validation(errors);
        }

        Set<String> allowedRoles = props.auth().publicRegistrationRoles() == null
                ? Set.of(Roles.PROFESSIONAL)
                : props.auth().publicRegistrationRoles().stream()
                .map(r -> r.trim().toUpperCase(Locale.ROOT))
                .collect(Collectors.toSet());
        if (!allowedRoles.contains(role)) {
            throw ApiException.forbidden("ROLE_NOT_ALLOWED", "Self-registration is not enabled for this role.");
        }

        if (accounts.existsByEmail(email)) {
            throw ApiException.conflict("EMAIL_ALREADY_REGISTERED", "An account with this email already exists.");
        }

        Instant now = clock.instant();
        Account account = new Account(email, fullName, passwordEncoder.encode(cmd.password()), now);
        if (!phone.isEmpty()) account.setPhone(phone);
        if (!trade.isEmpty()) account.setTrade(trade);
        account.getRoles().add(role);
        accounts.save(account);

        String code = issueCode(account, AccountCode.EMAIL_VERIFICATION, props.auth().codeTtl(), now);
        mailGateway.send(email, "Verify your Skillora email",
                "Your Skillora verification code is: " + code);
        audit.record(AuditEntry.of("ACCOUNT_REGISTERED").actor(account.getId()).target("account", account.getId())
                .details("role=" + role));

        return new RegisterResult(account.getId().toString(), email, fullName, account.getStatus().name(), true);
    }

    @Transactional
    public AuthSessionResult verifyEmail(String rawEmail, String rawCode) {
        String email = normalizeEmail(rawEmail);
        String code = rawCode == null ? "" : rawCode.replaceAll("\\s+", "");
        Map<String, String> errors = new LinkedHashMap<>();
        if (!EMAIL.matcher(email).matches()) errors.put("email", "Enter a valid email address.");
        if (!SIX_DIGITS.matcher(code).matches()) errors.put("code", "Enter the 6-digit verification code.");
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        Account account = accounts.findByEmail(email)
                .orElseThrow(() -> ApiException.badRequest("INVALID_VERIFICATION_CODE", "The verification code is invalid or expired."));
        Instant now = clock.instant();
        consumeCodeOrThrow(account.getId(), AccountCode.EMAIL_VERIFICATION, code, now, "INVALID_VERIFICATION_CODE");

        account.setEmailVerified(true);
        if (account.getStatus() == AccountStatus.PENDING_VERIFICATION) {
            account.setStatus(AccountStatus.ACTIVE);
        }
        account.touch(now);
        accounts.save(account);

        JwtService.Issued issued = jwtService.issue(account);
        audit.record(AuditEntry.of("EMAIL_VERIFIED").actor(account.getId()).target("account", account.getId()));
        return new AuthSessionResult(issued.token(), "Bearer", issued.expiresInSeconds(), issued.expiresAt(),
                AccountSummary.of(account));
    }

    @Transactional
    public AuthSessionResult login(String rawEmail, String password) {
        String email = normalizeEmail(rawEmail);
        Map<String, String> errors = new LinkedHashMap<>();
        if (!EMAIL.matcher(email).matches()) errors.put("email", "Enter a valid email address.");
        if (password == null || password.isEmpty()) errors.put("password", "Enter your password.");
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        Account account = accounts.findByEmail(email)
                .orElseThrow(() -> ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password."));

        Instant now = clock.instant();
        if (account.getLockedUntil() != null && account.getLockedUntil().isAfter(now)) {
            throw ApiException.tooManyRequests("ACCOUNT_LOCKED",
                    "Too many failed sign-in attempts. Please wait and try again.");
        }

        if (!passwordEncoder.matches(password, account.getPasswordHash())) {
            recordFailedLogin(account.getId(), now);
            audit.recordIndependent(AuditEntry.of("LOGIN_FAILED").actor(account.getId())
                    .target("account", account.getId()));
            throw ApiException.unauthorized("INVALID_CREDENTIALS", "Invalid email or password.");
        }

        if (account.getStatus() == AccountStatus.SUSPENDED) {
            String ref = account.getSuspensionRef() != null && !account.getSuspensionRef().isBlank()
                    ? account.getSuspensionRef()
                    : "SUSPENDED";
            throw ApiException.locked("ACCOUNT_SUSPENDED", "This account is suspended.",
                    Map.of("suspensionReference", ref));
        }
        if (account.getStatus() == AccountStatus.PENDING_VERIFICATION) {
            throw ApiException.forbidden("EMAIL_NOT_VERIFIED", "Verify your email address before signing in.");
        }
        if (account.getStatus() != AccountStatus.ACTIVE) {
            throw ApiException.forbidden("ACCOUNT_DISABLED", "This account is not active.");
        }

        account.setFailedLoginCount(0);
        account.setLockedUntil(null);
        account.touch(now);
        accounts.save(account);

        JwtService.Issued issued = jwtService.issue(account);
        audit.record(AuditEntry.of("ACCOUNT_SIGNED_IN").actor(account.getId()).target("account", account.getId()));
        return new AuthSessionResult(issued.token(), "Bearer", issued.expiresInSeconds(), issued.expiresAt(),
                AccountSummary.of(account));
    }

    @Transactional
    public void requestPasswordReset(String rawEmail) {
        String email = normalizeEmail(rawEmail);
        if (!EMAIL.matcher(email).matches()) {
            throw ApiException.validation("email", "Enter a valid email address.");
        }
        accounts.findByEmail(email).ifPresent(account -> {
            if (account.getStatus() != AccountStatus.DISABLED) {
                Instant now = clock.instant();
                String code = issueCode(account, AccountCode.PASSWORD_RESET, props.auth().resetTtl(), now);
                mailGateway.send(email, "Skillora password reset code",
                        "Your Skillora password reset code is: " + code);
                audit.record(AuditEntry.of("PASSWORD_RESET_REQUESTED").actor(account.getId())
                        .target("account", account.getId()));
            }
        });
    }

    @Transactional
    public void confirmPasswordReset(String rawEmail, String rawCode, String newPassword) {
        String email = normalizeEmail(rawEmail);
        String code = rawCode == null ? "" : rawCode.replaceAll("\\s+", "");
        Map<String, String> errors = new LinkedHashMap<>();
        if (!EMAIL.matcher(email).matches()) errors.put("email", "Enter a valid email address.");
        if (!SIX_DIGITS.matcher(code).matches()) errors.put("code", "Enter the 6-digit reset code.");
        if (newPassword == null || newPassword.length() < 8) {
            errors.put("newPassword", "Use a password of at least 8 characters.");
        }
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        Account account = accounts.findByEmail(email)
                .orElseThrow(() -> ApiException.badRequest("INVALID_RESET_CODE", "The reset code is invalid or expired."));
        Instant now = clock.instant();
        consumeCodeOrThrow(account.getId(), AccountCode.PASSWORD_RESET, code, now, "INVALID_RESET_CODE");

        account.setPasswordHash(passwordEncoder.encode(newPassword));
        account.bumpTokenVersion();
        account.setFailedLoginCount(0);
        account.setLockedUntil(null);
        account.touch(now);
        accounts.save(account);
        audit.record(AuditEntry.of("PASSWORD_RESET_COMPLETED").actor(account.getId())
                .target("account", account.getId()));
    }

    @Transactional
    public AppealResult submitSuspensionAppeal(AppealCommand cmd) {
        String email = normalizeEmail(cmd.email());
        String ref = trim(cmd.suspensionRef());
        String grounds = trim(cmd.grounds());

        Map<String, String> errors = new LinkedHashMap<>();
        if (!EMAIL.matcher(email).matches()) errors.put("email", "Enter a valid email address.");
        if (ref.isEmpty()) errors.put("suspensionRef", "Enter your suspension reference.");
        if (grounds.length() < 10) {
            errors.put("grounds", "Describe the grounds for reviewing your suspension (at least 10 characters).");
        }
        if (!errors.isEmpty()) throw ApiException.validation(errors);

        Account account = accounts.findByEmail(email)
                .orElseThrow(() -> ApiException.badRequest("INVALID_SUSPENSION_REFERENCE",
                        "No suspended account matches those details."));
        if (account.getStatus() != AccountStatus.SUSPENDED
                || account.getSuspensionRef() == null
                || !account.getSuspensionRef().equalsIgnoreCase(ref)) {
            throw ApiException.badRequest("INVALID_SUSPENSION_REFERENCE",
                    "No suspended account matches those details.");
        }

        String fileIdsCsv = cmd.fileIds() == null || cmd.fileIds().isEmpty()
                ? null
                : cmd.fileIds().stream().filter(s -> s != null && !s.isBlank()).map(String::trim)
                .collect(Collectors.joining(","));

        Instant now = clock.instant();
        SuspensionAppeal appeal = appeals.save(new SuspensionAppeal(account.getId(), ref, grounds, fileIdsCsv, now));
        audit.record(AuditEntry.of("SUSPENSION_APPEAL_SUBMITTED").actor(account.getId())
                .target("suspension_appeal", appeal.getId()).details("ref=" + ref));
        return new AppealResult(appeal.getId().toString(), appeal.getSuspensionRef(), appeal.getStatus(),
                appeal.getCreatedAt());
    }

    private String issueCode(Account account, String purpose, java.time.Duration ttl, Instant now) {
        String raw = String.format("%06d", RANDOM.nextInt(1_000_000));
        AccountCode entity = new AccountCode(account.getId(), purpose, hashCode(purpose, raw), now, now.plus(ttl));
        codes.save(entity);
        return raw;
    }

    private void consumeCodeOrThrow(java.util.UUID accountId, String purpose, String rawCode, Instant now,
                                    String errorCode) {
        List<AccountCode> active = codes.findByAccountIdAndPurposeAndConsumedAtIsNullOrderByCreatedAtDesc(accountId, purpose);
        if (active.isEmpty()) {
            throw ApiException.badRequest(errorCode, "The code is invalid or expired.");
        }
        AccountCode latest = active.get(0);
        if (latest.getExpiresAt().isBefore(now) || latest.getAttempts() >= props.auth().maxCodeAttempts()) {
            throw ApiException.badRequest(errorCode, "The code is invalid or expired.");
        }
        if (!latest.getCodeHash().equals(hashCode(purpose, rawCode))) {
            newTx.executeWithoutResult(s -> codes.findById(latest.getId()).ifPresent(c -> {
                c.incrementAttempts();
                codes.save(c);
            }));
            throw ApiException.badRequest(errorCode, "The code is invalid or expired.");
        }
        latest.consume(now);
        codes.save(latest);
    }

    private void recordFailedLogin(java.util.UUID accountId, Instant now) {
        newTx.executeWithoutResult(s -> accounts.findById(accountId).ifPresent(acc -> {
            int next = acc.getFailedLoginCount() + 1;
            acc.setFailedLoginCount(next);
            if (next >= props.auth().maxFailedLogins()) {
                acc.setLockedUntil(now.plus(props.auth().lockDuration()));
            }
            acc.touch(now);
            accounts.save(acc);
        }));
    }

    private String hashCode(String purpose, String raw) {
        return IdempotencyService.sha256(props.jwt().secret() + ":" + purpose + ":" + raw);
    }

    public static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase(Locale.ROOT);
    }

    private static String trim(String value) {
        return value == null ? "" : value.trim();
    }
}
