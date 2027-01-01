# Skillora Backend Implementation Inventory

## Status and scope

This document consolidates backend work described by the `sundhoos` branch's requirements, architecture, API contracts, data model, and acceptance scenarios. It covers shared backend responsibilities across the project, not only Sundhoos's professional module.

**Current repository evidence:** The `backend/` service now implements the shared foundation plus the complete Sundhoos (`PROFESSIONAL`) module scope, with Flyway migrations (`V1`, `V2`, `V100`, `V200`), OpenAPI contract (`backend/openapi.yaml`), `backend/docker-compose.yml`, and 15 passing automated backend tests (`.\mvnw.cmd test` against H2 in PostgreSQL compatibility mode; real PostgreSQL verification requires running `docker compose up -d`). Other teammates' domain implementations (Customer, Company, Support Officer, Administration) remain open and unchecked below.

## Planned backend architecture

- **Runtime:** Java 21 and Spring Boot in one modular API server.
- **Database:** PostgreSQL, with schema changes managed by Flyway versioned SQL migrations.
- **API:** JSON REST endpoints under `/api/v1`.
- **Authentication and authorization:** JWT identity plus role, capability, company-membership, and record-level access checks.
- **Realtime and delivery:** shared authorized messaging, notifications, and durable delivery events.
- **Files:** protected file metadata and downloads, authorized against the owning business record.
- **Module boundaries:** customer service, professional management, company/workforce, support, recommendations, administration, and shared platform services in one backend.

The [system architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md), [API conventions](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), and [database model](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) describe the design. Some architectural choices remain proposals and require team/supervisor approval.

## Sundhoos backend task list (my scope: Professional Management)

Only these tasks are in scope for the `sundhoos` branch. Other owners' domains (customer, company, support officer, administration) are listed below for reference only; Sundhoos delivers just the minimum shared foundation the professional module needs, plus the professional-facing endpoints that the Android app already calls (see `frontend/android/src/features/professional/*.js` for exact routes and DTOs). Tick a task only when code exists and its tests pass.

**Stack:** Java 21, Spring Boot, Maven wrapper, PostgreSQL + Flyway (tests use an embedded database), code under `backend/`.

### Phase A - Foundation (needed by every professional endpoint)
- [x] **BE-S01** Spring Boot project in `backend/` with Maven wrapper, package-by-module structure, `application.yml` profiles, `/api/v1/health`.
- [x] **BE-S02** Consistent error contract (code, message, fieldErrors, requestId, plus optional top-level extra fields such as `suspensionReference` / `conflicts`), request-ID filter, UUID ids, UTC timestamps, pagination envelope.
- [x] **BE-S03** Flyway baseline migration: `account`, `account_role`, `file_asset`, `notification`, `audit_event`, `idempotency_key`, `account_code`, `suspension_appeal`; seed role names only.
- [x] **BE-S04** Professional account registration, password hashing, sign-in with lockout, recovery (revokes prior JWTs via `tokenVersion`), JWT bearer auth, acting-account resolution, suspension check (`423` + `suspensionReference`) and appeal.
- [x] **BE-S05** Role/capability checks and record-level ownership checks (a professional only sees their own records; hidden records return 404).
- [x] **BE-S06** Protected file service: upload validation (type/size/purpose + magic-byte sniffing), metadata, authorized download by parent-record access.
- [x] **BE-S07** Notification service: durable events, deduplication by source event + recipient + channel, list, unread count, and mark-read for the professional.
- [x] **BE-S08** Idempotency-Key handling for retry-sensitive creates; append-only audit event writer.

### Phase B - Professional module (checklist items 1-6)
- [x] **BE-S10** Professional profile, service areas, service categories (read), dashboard summary (checklist 1).
- [x] **BE-S11** Canonical skills, aliases, professional skills, portfolio records with evidence links/files (checklist 2).
- [x] **BE-S12** Certificate uploads and verification submissions, status, requested corrections; approval authority stays with Administration (a minimal review endpoint `POST /admin/verifications/{id}/review` is provided only as a stub contract for Zaara) (checklist 3).
- [x] **BE-S13** Service-request read model for eligible professionals; itemised quotations create/revise/withdraw with totals validation and status (checklist 4).
- [x] **BE-S14** Availability rules, calendar, bookings and work-order lifecycle with conflict-free reservations (pessimistic lock on `professional_availability` + transactional overlap recheck) (checklist 5).
- [x] **BE-S15** Job progress, service chat, completion evidence, correction/approval status, completed-job history (checklist 6).
- [x] **BE-S16** Ratings/review summaries and earnings summaries for the professional (checklist 6).

### Phase C - Career and support integration (checklist items 7-8)
- [x] **BE-S20** Vacancies (read/browse), applications (create with duplicate prevention + idempotency, list own) usable even when recommendations are disabled.
- [x] **BE-S21** Deterministic recommendation endpoints: vacancy matches, skill gaps (canonical skill IDs, required/preferred matched/missing), training recommendations from the reviewed catalogue; explicit `INSUFFICIENT_DATA` and `503 RECOMMENDATIONS_UNAVAILABLE` states behind feature flags.
- [x] **BE-S22** Professional support entry: ticket categories, create ticket, list own tickets (`scope=own`), ticket detail, conversation, messages, mark read, safe referrals, feedback, and Help Centre articles/feedback (own tickets only, no admin notes).

### Phase D - Verification and delivery
- [x] **BE-S30** Unit tests: validation, quotation totals, booking conflict rules, skill-gap/ranking determinism (`ProfessionalDomainUnitTest`).
- [x] **BE-S31** Spring integration tests: HTTP status/error contracts, authorization and negative access (`FoundationIntegrationTest`, `ProfessionalModuleIntegrationTest`, `CareerAndSupportIntegrationTest`, `RecommendationsDisabledIntegrationTest`).
- [x] **BE-S32** Concurrency/idempotency tests: simultaneous overlapping bookings (one winner, 200 vs 409), duplicate quote/application retries (`ConcurrencyAndIdempotencyIntegrationTest`).
- [x] **BE-S33** End-to-end professional journey test covering all 8 Sundhoos deliverables (`ProfessionalJourneyE2EIntegrationTest`).
- [x] **BE-S34** OpenAPI document (`backend/openapi.yaml`), local setup instructions in `backend/README.md`, `backend/docker-compose.yml`, and Android wiring notes (`EXPO_PUBLIC_API_BASE_URL`).

---

## Backend work by domain

### Platform foundation and identity

- [ ] Create the Spring Boot service, module/package structure, configuration, health endpoint, and error handling.
- [ ] Configure PostgreSQL connectivity and Flyway migrations; provide repeatable local development setup.
- [ ] Implement account registration for eligible public roles, email verification, password hashing, sign-in, recovery, and profile management from the approved baseline.
- [ ] Implement JWT authentication and resolve the acting account for every protected request.
- [ ] Enforce role and capability grants, including Administrator-controlled creation and provisioning of Customer Support Officer permissions.
- [ ] Validate company membership and acting-company context from server-side records; never trust a company ID supplied by the client without checking membership.
- [ ] Return a consistent error response with code, message, field errors, and request ID.
- [ ] Seed role names only where specified; do not create default login accounts.

### Customer service

- [ ] Manage customer profiles and service-category discovery.
- [ ] Search professionals using category, area, verification, rating, and optional confirmed availability.
- [ ] Create service requests with the required details, urgency, attachments, and lifecycle.
- [ ] Accept and persist itemised quotations; support comparison and selection.
- [ ] Manage booking creation, availability rechecks, duplicate reservation prevention, cancellation, rescheduling, repeat service, and project workflows retained in the approved baseline.
- [ ] Track job status, work evidence, customer/provider communications, reviews, and notifications.
- [ ] Process direct warranty and after-service requests through the administrative case workflow.
- [ ] Maintain the loyalty ledger, earning/redemption rules, and authorized wallet reads/writes.

### Professional management (Sundhoos)

- [x] Create professional profiles, service categories, canonical skills, and portfolio records.
- [x] Support certificate/document uploads and professional verification submissions/status; keep approval authority with Administration (stub review endpoint provided for Zaara).
- [x] Create and update itemised quotations for eligible customer requests.
- [x] Store availability and schedule data; support bookings and work-order lifecycle while preventing conflicting reservations.
- [x] Record job progress, completion evidence, and completed-job history.
- [x] Supply ratings/review summaries and earnings data to authorized professional views.
- [x] Provide the authenticated professional profile and canonical skills to optional career APIs.
- [x] Integrate vacancy matches, skill-gap results, and training resources while allowing ordinary vacancy browsing when recommendations are disabled or unavailable.
- [x] Provide support-ticket entry and access to the professional's own tickets through the shared support APIs.

The [work distribution](Docs/workload/Work%20Distribution.md) assigns professional profile, skills, portfolio, certificate and verification submissions, quotations, availability, booking management, completed jobs, ratings, and earnings to Sundhoos. Handoffs include availability/quotations to Rasheeth's booking flow, verification to Zaara's governance workflow, and career/support integrations with Humaidh.

### Company and workforce

- [ ] Manage company accounts, profiles, and verification submissions/status.
- [ ] Restrict vacancy publication to active, verified companies.
- [ ] Manage vacancies, required/preferred skills, applications, and application status.
- [ ] Manage company employees, teams, worker assignments, workforce calendars, and schedules.
- [ ] Enforce company ownership and membership for vacancy, workforce, and candidate reads/writes.
- [ ] Provide company analytics and candidate-match integration, without making hiring decisions on the company's behalf.
- [ ] Provide authorized company representatives with support-ticket context and access.

### Customer Support Officer

- [ ] Create and list tickets for customers, professionals, and authorized company representatives.
- [ ] Implement queue summaries, assigned-ticket access, claim/assignment/reassignment, category and priority triage.
- [ ] Enforce the ticket lifecycle: OPEN, ASSIGNED, IN_PROGRESS, WAITING_FOR_USER, REFERRED_TO_ADMIN, RESOLVED, CLOSED, and REOPENED.
- [ ] Persist ticket status/assignment/category/priority history, actor, reason, timestamp, and version.
- [ ] Implement ticket conversations, durable messages, attachments, read markers, reconnect history, and authorized realtime delivery.
- [ ] Implement case referrals with minimum necessary context, selected evidence, checked case links, and safe status projections. Keep case decisions with Administration.
- [ ] Manage Help Centre categories and article revisions, including draft, publish, archive, public search, and article feedback.
- [ ] Manage categorized response templates and preserve the edited reply as the sent message.
- [ ] Track first-response, queue-wait, resolution, pause, reopen-cycle, and overdue metrics from ordered status events.
- [ ] Send deduplicated notifications for creation, assignment, replies, state changes, referrals, resolution, feedback requests, and deadlines.
- [ ] Provide scoped support dashboard/analytics for volume, status, priority, category, response/resolution, overdue work, referrals, and satisfaction.
- [ ] Restrict support officers to general guidance and referrals; deny administrative verification, dispute, warranty, rework, account, role, fraud, and trust decisions.

### Administration, trust, and governance

- [ ] Manage accounts, role grants, support permissions, and audited access.
- [ ] Review professional, company, and certificate verification submissions.
- [ ] Own administrative dispute, warranty, rework, fraud, suspicious-activity, trust, and suspension/appeal decisions.
- [ ] Validate support referrals and provide officers/requesters with only authorized status summaries.
- [ ] Manage service categories, loyalty rules, administrative data, and platform analytics.
- [ ] Record audit events for role changes, verification decisions, case decisions, referrals, and exceptional ticket oversight.

## Shared backend contracts and data behavior

### API conventions

- [ ] Use UUID identifiers and UTC ISO-8601 timestamps; paginate list responses with stable ordering.
- [ ] Authenticate protected routes with the approved JWT bearer scheme.
- [ ] Apply authorization to REST, realtime subscriptions, message history, and every file download.
- [ ] Return 404 for records outside the viewer's permitted scope where existence should not be disclosed; use 403 for a known role/capability denial.
- [ ] Use common HTTP semantics for invalid input, unauthenticated/unauthorized access, hidden records, conflicts, and unexpected failures.
- [ ] Require `expectedVersion` on concurrency-sensitive support mutations and return conflict responses for stale updates.
- [ ] Use actor- and operation-scoped idempotency for retry-sensitive creates and messages.
- [ ] Keep list/detail DTOs role-projected; never return private administrative case notes in support or requester responses.
- [ ] Translate reviewed contracts into OpenAPI before implementation.

### Persistence, consistency, and audit

- [ ] Use migrations and database constraints for foreign keys, uniqueness, valid enums/ranges, and one active record where required.
- [ ] Keep ticket state, event history, message/read state, and durable notification events transactionally consistent.
- [ ] Use optimistic versioning or conditional writes for claims and state changes; concurrent claims must have one winner.
- [ ] Keep service conversations and support conversations separate by purpose and authorization policy.
- [ ] Enforce file purpose and parent-record access for uploads, attachments, and downloads.
- [ ] Keep referral lifecycle separate from the administrative case lifecycle; use validated case references and preserve auditable handoffs.
- [ ] Audit actor, action, target, time, reason where required, and request ID.
- [ ] Deduplicate notifications by source event, recipient, and channel; delivery retries must not create duplicates.
- [ ] Confirm retention, deletion/reference behavior, case-link schema, approved SLA targets, and catalogue permissions before migrations.

### Recommendation services

- [ ] Implement feature 6 provider recommendations: up to ten active, verified professionals filtered by category/area and optional confirmed availability; deterministic rated/unrated ordering and empty results.
- [ ] Implement feature 7 vacancy/candidate matching with published/open vacancy, verified company, mandatory eligibility, and candidate visibility rules.
- [ ] Implement feature 10 skill-gap analysis using canonical skill IDs and separate required/preferred matched and missing sets.
- [ ] Return an explicit insufficient-data state rather than inventing gaps or match confidence.
- [ ] Implement feature 11 training recommendations from active, reviewed catalogue entries mapped to canonical skills; include reviewed URL, provider, language, cost, date, and covered skills.
- [ ] Use deterministic ordering and explain match reasons; exclude ineligible records before ranking.
- [ ] Make recommendation features independently disableable and return an explicit unavailable state; core service, career, and workforce workflows must continue.
- [ ] Add and govern the training-resource catalogue, including active state, review date, and skill mappings.

The recommendation implementation plan proposes deterministic Spring Boot/PostgreSQL rules instead of the earlier separate Python AI service. This change, candidate visibility rules, and the final eligibility policy remain subject to approval.

## Data entities described by the design

The proposed schema reuses shared `account`, `account_role`, company authorization, conversations, participants, messages, file assets, notifications, and administrative cases. It uses professional profiles/skills, vacancies/vacancy skills, canonical skills, and aliases for recommendations.

Support-specific proposed entities include:

- `ticket_category`, `support_ticket`, and ordered `support_ticket_event`.
- Ticket-linked conversation/message membership, read markers, typed attachment links.
- `ticket_referral` with checked administrative-case linkage and safe status.
- `support_feedback`, article categories, knowledge articles/revisions/feedback, and response templates.
- `training_resource` and `training_resource_skill`.

The design proposes UUID primary keys, UTC timestamps, foreign keys, version checks, unique constraints, and indexes for queue/creator/status queries. These are logical proposals; exact migration design must follow the approved baseline and database engine.

## Backend verification work

- [ ] Unit-test domain rules, DTO validation, state transitions, and deterministic recommendation ranking.
- [ ] Run Spring integration tests for HTTP status/error contracts, authorization, and transaction boundaries.
- [ ] Run PostgreSQL-backed tests for migrations, constraints, concurrent claims, state updates, referral uniqueness, and report queries.
- [ ] Test negative access for other users, unassigned officers, revoked company membership, former assignees, attachments, realtime subscriptions, and administrative boundaries.
- [ ] Test retry/idempotency behavior, notification deduplication, and delivery after commit.
- [ ] Test SLA calculation using fixed UTC fixtures, paused intervals, priority changes, referrals, and reopened cycles.
- [ ] Test recommendation eligibility, deterministic ties, missing data, empty results, inactive records, and graceful unavailability.
- [ ] Complete the 27 proposed scenarios in [Support Acceptance and Traceability](Docs/requirements/Support%20Acceptance%20and%20Traceability.md) and add baseline domain scenarios as their APIs are implemented.

The Sundhoos backend suite passes 15/15 Maven tests (`.\mvnw.cmd test`) against H2 in PostgreSQL compatibility mode. Real PostgreSQL validation (`backend/docker-compose.yml`) and cross-team acceptance scenarios require a running PostgreSQL instance and teammates' domain modules.

## Implementation sequence

1. **Resolve decisions:** approve baseline vs proposed requirements, module ownership, role/capability matrix, realtime transport, recommendation approach, candidate visibility, referral/retention policy, SLA targets, and reopen window.
2. **Build the service foundation:** Spring Boot project, configuration, health check, migrations, error contract, and PostgreSQL test setup.
3. **Implement identity and shared services:** accounts, JWT, RBAC, company authorization, file service, notifications, and shared conversation primitives.
4. **Deliver vertical marketplace modules:** customer requests/bookings and professional profile/skills/verification/availability/quotations, then company hiring/workforce and administration.
5. **Deliver support:** ticket and conversation slice first, then referrals, Help Centre, templates, notifications, deadlines, feedback, and analytics.
6. **Integrate recommendations:** implement the four optional routes/catalogue and connect authorized client workflows.
7. **Verify and release:** migrations, PostgreSQL integration, access-denial tests, concurrency/retry tests, cross-module acceptance flows, and deployment documentation.

## Current progress

| Backend area | Specification evidence | Runnable implementation in this branch |
| --- | --- | --- |
| Platform/API foundation | Architecture, setup, and API contract | Implemented (`BE-S01`–`BE-S08`) & verified via `FoundationIntegrationTest` (H2 PostgreSQL mode) |
| Professional domain (Sundhoos) | Baseline requirements, ownership, and handoffs | Implemented (`BE-S10`–`BE-S16`) & verified via `ProfessionalModuleIntegrationTest`, `ConcurrencyAndIdempotencyIntegrationTest`, `ProfessionalJourneyE2EIntegrationTest` |
| Customer / company domains | Baseline requirements, ownership, and handoffs | Out of Sundhoos scope (not implemented in this branch) |
| Support (professional entry & Help Centre) | CS-01–CS-12 (requester-facing slice) | Implemented (`BE-S22`) & verified via `CareerAndSupportIntegrationTest`; full Support Officer portal out of Sundhoos scope |
| Recommendations (professional career slice) | REC-06/07/10/11/12 and implementation plan | Features 7, 10, 11 implemented (`BE-S20`–`BE-S21`) with feature flags (`503 RECOMMENDATIONS_UNAVAILABLE`) & verified |
| Administration/governance | Role boundaries, requirements, and handoffs | Minimal `POST /admin/verifications/{id}/review` stub only; full Admin module out of Sundhoos scope |
| Database and tests | Logical schema and proposed acceptance coverage | Flyway `V1`, `V2`, `V100`, `V200`, `docker-compose.yml`, `openapi.yaml`; 15/15 backend tests green on H2 PostgreSQL mode |

Backend Sundhoos checklist: **22/22 `BE-S*` items complete** (automated verification ran against H2 in PostgreSQL compatibility mode; run against real PostgreSQL with `docker compose up -d` before team integration). Other teammates' modules remain open.

## Backend references

- [System architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md)
- [API conventions and DTOs](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md)
- [Database models and entities](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md)
- [Software requirements](Docs/requirements/Software%20Requirements.md)
- [Interim Report amendments and open decisions](Docs/requirements/Interim%20Report%20Amendments.md)
- [Work distribution and handoffs](Docs/workload/Work%20Distribution.md)
- [Recommendation implementation plan](Docs/design/Recommendation%20Implementation%20Plan.md)
- [Support acceptance and traceability](Docs/requirements/Support%20Acceptance%20and%20Traceability.md)
- [Local setup and delivery sequence](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md)
