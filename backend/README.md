# Skillora Backend — Sundhoos Professional Management Scope

Java 21 + Spring Boot 3.3.5 modular API server mounted under `/api/v1`.
This backend implements the shared foundation plus the complete **Sundhoos branch** (`PROFESSIONAL` module) matching every route and DTO used by `frontend/android/src/features/professional/*.js`.

## Structure

- `com.skillora.platform` — `/health`, `RequestIdFilter`, `ErrorResponse`, `ApiException`, `GlobalExceptionHandler`, `PageParams`/`PageResponse`, `IdempotencyService`, `SkilloraProperties`.
- `com.skillora.identity` — registration, email verification, sign-in with lockout/suspension (`423` + `suspensionReference`), password reset (revokes JWTs via `tokenVersion`), suspension appeals, JWT bearer security, `AccessGuard`, `MailGateway`.
- `com.skillora.files` — protected multipart upload (JPEG/PNG/WebP/PDF magic-byte sniffing), authorized download, `FileAccessPolicy` extension point.
- `com.skillora.notifications` — durable deduplicated notifications (`IN_APP`), list/unread/mark-read endpoints.
- `com.skillora.audit` — append-only audit event writer (`record` and `recordIndependent`).
- `com.skillora.professional` — service categories, profile & dashboard, canonical skills/aliases & portfolio, verification submissions (+ minimal Admin stub contract for Zaara), service requests & itemised quotations, availability/schedule/bookings with pessimistic locking, work orders, service chat, completion evidence, completed-job history & earnings.
- `com.skillora.career` — vacancies, applications (duplicate prevention + idempotency), training catalogue, deterministic vacancy matching (feature 7), skill gaps (feature 10), and training recommendations (feature 11) behind feature flags (`503 RECOMMENDATIONS_UNAVAILABLE` when disabled).
- `com.skillora.support` — ticket categories, own-ticket creation/detail/messages/read markers/referrals/feedback, Help Centre articles and helpfulness votes.

Flyway migrations (portable SQL for PostgreSQL and H2 PostgreSQL mode):
- `V1__platform_baseline.sql`, `V2__identity_codes_and_appeals.sql` — foundation (no accounts seeded; role names only).
- `V100__professional_module.sql` — professional schema + categories & canonical skills catalogue.
- `V200__career_and_support.sql` — career, training catalogue, sample open vacancies, support, and published Help Centre articles.

OpenAPI contract: [openapi.yaml](openapi.yaml).

## Run Tests

No local PostgreSQL or Docker is required for the test suite (uses H2 in PostgreSQL compatibility mode):

```powershell
cd backend
.\mvnw.cmd test
```

## Run Locally with PostgreSQL

1. Start PostgreSQL:
   ```powershell
   cd backend
   docker compose up -d
   ```
2. Start the API server (`dev` profile logs verification/reset codes to stdout because no SMTP gateway is configured):
   ```powershell
   $env:DB_PASSWORD="skillora_dev_password"
   .\mvnw.cmd spring-boot:run
   ```
3. Verify: `http://localhost:8080/api/v1/health` returns `{"status":"UP"}`.

## Connect the Android App

Set `EXPO_PUBLIC_API_BASE_URL` in `frontend/android/.env` (see `frontend/android/.env.example`):

- Android emulator: `http://10.0.2.2:8080/api/v1`
- iOS simulator / local web: `http://localhost:8080/api/v1`
- Physical device on LAN: `http://<YOUR_PC_LAN_IP>:8080/api/v1`

## Important Notes

- **No default login accounts** are seeded. Register via `POST /api/v1/auth/register` and read the 6-digit verification code from the server log in `dev` mode.
- **Database verification caveat:** automated tests run against H2 in PostgreSQL compatibility mode (`MODE=PostgreSQL`). Run against real PostgreSQL (`docker compose up -d`) before final team deployment to verify production driver, locking, and Flyway behavior.
- **Cross-module handoffs:**
  - Rasheeth (booking owner): `GET/PUT /professionals/me/availability`, `POST /bookings/{id}/confirm|decline|reschedule|cancel`, quote endpoints.
  - Zaara (admin/governance): `POST /admin/verifications/{id}/review` is provided as a minimal stub contract gated by `ROLE_ADMINISTRATOR`.
  - Humaidh (recommendations/support): `skillora.recommendations.*` feature flags allow independent toggling with graceful `503 RECOMMENDATIONS_UNAVAILABLE`.
