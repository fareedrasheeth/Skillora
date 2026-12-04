# Skillora API Conventions and DTOs

**Team CodeX | Project Skillora**

**5 December 2026 | Draft contract for team review**

The agreed interface is JSON over REST under `/api/v1`, described in OpenAPI. The DTOs (data transfer objects), endpoint names and response codes below are proposed contracts. Each owner should verify them with both app teams before publishing the corresponding OpenAPI operation.

## Common conventions

| Area | Proposed convention |
| --- | --- |
| Names and identifiers | Use plural resource paths, camelCase JSON properties and UUID IDs. Use action routes for transitions that have business rules. |
| Dates and scheduling | Send timestamps with an explicit offset, preferably UTC. Display them in the applicable local time zone. For reservations, `startsAt` is inclusive and `endsAt` is exclusive. |
| Money | Use integers in minor units with a currency code, such as `amountMinor: 1000000` and `currency: "LKR"` for LKR 10,000. Copy the agreed amount into historical records. |
| Lists | Accept `page` (zero-based) and `size` on paginated lists. Return `items`, `page`, `size`, and `totalItems`. Always apply a stable sort. Provider discovery is a bounded result of up to ten professionals. |
| Access | Authenticate web requests with the session cookie and Android requests with `Authorization: Bearer <access-token>`. Check permissions on the resource identified by the URL and on referenced IDs. Derive the acting person from authentication. |
| Mutations | Validate the current state, authorisation and references before writing. Return `201` for creation, `200` for an updated DTO and `204` for a successful action with no body. Define replay behaviour for retry-sensitive requests in OpenAPI. |
| Files | Submit a file through an authorised upload operation. Use its returned `fileId` in business DTOs and enforce the intended purpose on attachment and download. |
| Compatibility | Change the OpenAPI definition alongside the API. Prefer additive changes within v1 and coordinate any change that removes or redefines a field with both app teams. |

### Error DTO

```json
{
  "code": "SCHEDULE_CONFLICT",
  "message": "An assigned professional is unavailable for the selected time.",
  "fieldErrors": {},
  "requestId": "b5cff899-7dcf-4f05-b915-acf8feea4914"
}
```

| Status | When to use |
| --- | --- |
| `400` | Invalid fields, dates or request shape. Provide field-specific messages when applicable. |
| `401` | Authentication is missing, expired or invalid. |
| `403` | The authenticated person does not have the required permission. |
| `404` | The resource is absent or its existence must be hidden from the requester. |
| `409` | The state has changed, a schedule conflicts or a unique operation already exists. |
| `500` | An unexpected error occurred. Record diagnostics internally and return a safe response with a request ID. |

## Routes and DTOs

All paths below are relative to `/api/v1`. Optional fields use `?`. Status sets and routes remain open for team review.

| Operation | Request DTO | Response DTO and guard |
| --- | --- | --- |
| `POST /auth/login`, `GET /auth/me`, `POST /auth/logout` | `LoginRequest {email, password}` | `AccountContext {accountId, roles, memberships}`. Login or token renewal also sets the agreed web cookie or returns the Android token response. Define registration, verification and reset in the identity contract. |
| `GET /professionals/{id}` | — | `ProfessionalSummary {id, displayName, verified, companyAffiliations, averageRating?, reviewCount, serviceAreaIds, skillIds}`. Affiliations contain company ID and display name. |
| `POST /companies/{id}/invitations`, `POST /invitations/{id}/accept` | `CompanyInvitationRequest {email, role}` | `MembershipSummary {id, companyId, accountId, role, status}`. Acceptance binds the signed-in invitee. |
| `GET /professionals/recommendations` | Query `categoryId, areaId, startsAt?, endsAt?` | `ProviderResults {items: ProfessionalSummary[]}`. Supply both dates together when filtering availability. |
| `POST /service-requests` | `ServiceRequestCreate {categoryId, areaId, description, preferredStartsAt?, budgetMinor?, urgent, attachmentIds, targetType, targetId?}` | `ServiceRequestSummary {id, customerId, targetType, status}`. Proposed targets are `PROFESSIONAL` and `COMPANY`; adopt target cardinality with the quote workflow. |
| `POST /service-requests/{id}/quotes`, `GET /service-requests/{id}/quotes` | `QuoteCreate {items, currency, durationMinutes, notes?}`. Each item has a description, quantity and unit price in minor units. | `QuoteSummary {id, requestId, providerType, providerId, totalMinor, currency, durationMinutes, revision, status}`. Server derives the provider and totals. |
| `PUT /quotes/{id}/crew` | `CrewProposal {leadProfessionalId, professionalIds}` | `CrewProposal`. Company manager only. Each professional must be eligible for the company job. The lead must be in the crew. A changed crew updates the quote revision used at confirmation. |
| `POST /bookings` | `ConfirmBookingRequest {quoteId, quoteRevision, startsAt}` | `BookingSummary {id, quoteId, route, status, startsAt, endsAt, leadProfessionalId, professionalIds}`. Customer only. Reserve the full crew atomically and reject conflicts or stale revisions. |
| `POST /bookings/{id}/start`, `POST /bookings/{id}/submit-completion` | `CompletionSubmission {evidenceFileIds, note?}` for submission | `BookingSummary`. Assigned actor for start and professional or crew lead for submission. |
| `POST /bookings/{id}/completion-decision` | `CompletionDecision {decision, reason?}` | `BookingSummary`. Customer only. Proposed decisions are `APPROVE` and `REQUEST_CORRECTION` with a reason for correction. |
| `POST /companies/{id}/vacancies`, `POST /vacancies/{id}/publish` | `VacancyCreate {title, description, kind, requiredSkillIds, preferredSkillIds}` | `VacancySummary {id, companyId, kind, status}`. Publishing requires an active verified company. Kinds are `EMPLOYMENT` and `CONTRACT`. |
| `POST /vacancies/{id}/applications`, `POST /applications/{id}/decision` | `ApplicationCreate {note?}` or `ApplicationDecision {decision, reason?}` | `ApplicationSummary {id, vacancyId, professionalId, status}`. One application per professional and vacancy. Only authorised company staff can decide. |
| `GET /vacancy-matches`, `GET /vacancies/{id}/candidate-matches`, `GET /vacancies/{id}/skill-gaps` | Page options where applicable | `SkillComparison {matchedRequiredSkillIds, missingRequiredSkillIds, matchedPreferredSkillIds, missingPreferredSkillIds, insufficientData}`. Match results also include the candidate or vacancy ID and reasons. Company candidate visibility needs review. |
| `GET /vacancies/{id}/training-recommendations` | Page options if needed | `TrainingResourceSummary {id, title, provider, url, skillIds, language, costLabel}` from the maintained catalogue. |
| `POST /companies/{id}/freelance-contracts`, `POST /freelance-contracts/{id}/accept` | `ContractProposal {applicationId, scope, serviceRequestId?, startsAt?, endsAt?, amountMinor, currency, terms}` | `ContractSummary {id, companyId, professionalId, scope, status, amountMinor, currency}`. Scope is `SINGLE_JOB` or `MULTIPLE_ASSIGNMENTS`. For a single job, propose linking the source service request before booking confirmation. |
| `POST /payment-obligations/{id}/declarations` | `ExternalPaymentDeclaration {reference?, paidAt, evidenceFileId?}` | `PaymentObligationSummary {id, kind, amountMinor, currency, status}`. Keep declaration history. Confirmation actors, evidence and partial-payment policy need review. |

### Booking response example

```json
{
  "id": "84ad48f3-4dda-4c22-af6b-c0cc4b502965",
  "quoteId": "bb8ed813-e91f-4bdb-9b84-00afcf4f3e22",
  "route": "COMPANY",
  "status": "CONFIRMED",
  "startsAt": "2027-02-08T03:30:00Z",
  "endsAt": "2027-02-08T05:30:00Z",
  "leadProfessionalId": "c9799849-beb6-4eff-822f-b3ec4df447bf",
  "professionalIds": [
    "c9799849-beb6-4eff-822f-b3ec4df447bf",
    "a895fb0d-2843-435b-960a-517def8be40c"
  ]
}
```

The accepted quote determines duration. The server resolves the named crew, verifies company eligibility and applies all time claims together. If any professional already has overlapping direct or company work, respond with `409 SCHEDULE_CONFLICT`. A retry must never create a second booking or duplicate calendar reservations.

## DTOs to review with the feature owners

| Workflow | Example DTO fields |
| --- | --- |
| Profile and verification | `ProfileUpdate {displayName, description, skillIds, serviceAreaIds}`, `VerificationSubmission {documentIds}`, `VerificationDecision {decision, reason}` |
| Calendar and booking changes | `AvailabilityWindow {startsAt, endsAt}`, `BookingReschedule {startsAt}`, `BookingCancellation {reason}`. A rejected reschedule preserves the existing reservation. |
| Projects and recurring work | `ProjectSummary {id, companyId, status, milestones}`, `MilestoneSummary {id, title, dueAt?, status, bookingIds}`, `RecurringServiceSummary {id, status, upcomingBookingIds}`. Agree recurrence inputs before committing the write contract. |
| Chat and notifications | `MessageCreate {body, attachmentIds}`, `MessageView {id, senderId, sentAt, body, attachmentIds}`, `NotificationView {id, kind, createdAt, readAt?, resourceId?}` |
| Reviews, cases and loyalty | `ReviewCreate {bookingId, rating, comment?}`, `ServiceCaseCreate {bookingId, kind, description, evidenceFileIds}`, `LoyaltyBalance {availablePoints, updatedAt}` |

## OpenAPI handoff

- Start with request and response examples for login, quote acceptance, crew conflict, contract acceptance and payment declaration. Share matching mock data with both app teams.
- Extend the same contract for profiles, verification, availability edits, cancellation/rescheduling, recurring bookings, projects, chat, notifications, warranties, disputes, loyalty and reporting as their owners review the workflows.
- Check each operation against the [SRS](../Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) and [database models](Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md). The OpenAPI document becomes the implementation contract once reviewed.
