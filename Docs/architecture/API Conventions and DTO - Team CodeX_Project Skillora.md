# Skillora API Conventions and DTOs

**Team CodeX · Proposed contracts for team and supervisor review**

The contracts add support and describe the four recommendation routes. Existing service, identity, after-service, workforce and governance APIs keep their domain ownership. Earlier unapproved route proposals are linked in the [amendment log](../requirements/Interim%20Report%20Amendments.md).

## Conventions

- Routes below are relative to `/api/v1`. Use JSON, UUIDs, UTC ISO 8601 timestamps and `page` / `size` with stable ordering for lists. Use `Page<T> {items, page, size, totalItems}`. The server derives account identity and validates any claimed company membership.
- Authenticate protected requests with the baseline JWT bearer contract. Role, capability and record checks run before reads, writes or real-time delivery. Details outside the permitted scope return 404 to avoid leaking record existence. Use 403 for a known role or capability denial.
- Use `ErrorResponse {code, message, fieldErrors, requestId}`. Common responses are 400 for invalid fields, 401 for missing or invalid credentials, 403 for permission, 404 for absent or hidden records, 409 for stale/duplicate or invalid-state actions and 500 for unexpected errors. Treat 503 `RECOMMENDATIONS_UNAVAILABLE` as an optional feature outage. Use the same error shape on the affected route.
- Ticket mutations require `expectedVersion` where listed. Use an idempotency key scoped by authenticated actor and operation on retry-sensitive creation and message writes. Return the prior result for the same key and request. Reject mismatched reuses. File IDs must come from authorised support uploads.
- `User` below means a Customer, Professional or active authorised Company representative. `Officer` means a Customer Support Officer with the named capability. `Admin` means an Administrator with the named oversight or case-handling permission.

## Appeal access without sign-in

| Method and path | Request | Response |
| --- | --- | --- |
| `POST /support/suspension-appeals` | Multipart `email, reference, grounds, file?` with an `Idempotency-Key` per draft. The optional evidence file follows support upload rules. | Empty 202 on acceptance and replay. No public account or reference check. |
| `POST /support/suspension-appeals/status` | JSON `{code}` supplied through a verified channel | 200 `{ticketStatus, referralState?, approvedUpdate?}`. Unknown and expired codes return the same 404. No ticket, account or evidence access. |

## Support tickets, messages and referrals

For administrative reads, include `X-Oversight-Purpose` (`AUDIT` or `REFERRAL`) and `X-Oversight-Reason` (1–500 characters, nonblank). Use `scope=oversight` for the ticket list. Each ticket requires an active grant for the signed-in administrator and the requested purpose. Oversight reads require an audit acknowledgement before returning data. See [administrative oversight](Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#administrative-oversight).

| Method and path | Purpose and access | Request | Success and route-specific validation |
| --- | --- | --- | --- |
| `GET /support/ticket-categories` | Users and Officers read active categories | — | 200 list of `TicketCategoryView {id, name}`. List only categories available for support intake. |
| `GET /support/notifications` | Recipient lists currently accessible in-app alerts | `page, size` | 200 `Page<NotificationView>` ordered by creation time descending, then ID. |
| `GET /support/notifications/{id}` | Recipient opens an alert | — | 200 `NotificationView {id, ticketId, kind, createdAt, read}`. A missing or inaccessible alert returns 404. |
| `PUT /support/notifications/{id}/read` | Recipient marks an alert read | — | 204. Retain the first read time and leave conversation read markers unchanged. |
| `POST /support/attachments` | User uploads a ticket description attachment | Multipart `file`, optional `companyId` | 201 `{id, fileName, contentType, size}`. Check current company authority when supplied. |
| `POST /support/tickets/{id}/attachments` | Current participant uploads a message attachment | Multipart `file` | 201 `{id, fileName, contentType, size}`. Derive company from the ticket. Reject resolved and closed tickets with 409. |
| `GET /support/tickets/{id}/attachments/{fileId}` | Current participant or audited administrator downloads a linked file | — | 200 binary attachment. Return 404 for missing, unlinked or inaccessible files. |
| `POST /support/tickets` | User creates a ticket | `TicketCreate {subject, description, categoryId, companyId?, fileIds?}` | 201 `TicketDetail`. Validate nonblank subject and description, active category, role, company membership and file purpose. Server sets OPEN and MEDIUM. |
| `GET /support/tickets` | User’s own records, Officer’s assigned or queue scope, Admin oversight | `TicketQuery {scope, status?, priority?, categoryId?, q?, page, size}` | 200 `Page<TicketSummary>`. Validate filters. Queue-only views expose minimal metadata. Search only fields visible in the requested scope. |
| `GET /support/tickets/{id}` | Creator, assigned Officer or audited oversight | — | 200 `TicketDetail` with ordered `statusHistory`. Only the assigned Officer receives `activityHistory`. Only the requester receives their saved `feedback` receipt. |
| `PUT /support/tickets/{id}/assignment` | Eligible Officer claims, queue manager assigns/reassigns | `AssignmentUpdate {officerId?, reason?, expectedVersion}` | 200 `TicketDetail` when the actor becomes the assignee, or a limited queue summary when assigning someone else. Omitted officer ID claims the ticket for the actor. Validate status, active officer and queue authority. 409 `ASSIGNMENT_CONFLICT` on stale or unavailable assignments. |
| `PATCH /support/tickets/{id}` | Assigned Officer or queue manager changes priority or category | `TicketTriage {priority?, categoryId?, expectedVersion, reason?}` | 200 `TicketDetail` for the assignee or a limited queue summary for a manager. Require at least one change. Record each changed field under one version. Return 409 for a stale version or finished ticket. |
| `POST /support/tickets/{id}/transitions` | Assigned Officer changes state. Creator may reopen eligible ticket. | `TicketTransition {to, reason?, resolution?, expectedVersion}` | 200 `TicketDetail`. Validate the SRS transition table. Use message send for user reply and the referral route for REFERRED_TO_ADMIN. 409 `INVALID_TICKET_TRANSITION` or `STALE_TICKET`. |
| `GET /support/tickets/{id}/conversation` | Ticket participant or audited oversight | — | 200 `ConversationView {id, ticketId, unreadCount, lastMessageAt?}`. One conversation per ticket. |
| `GET /support/tickets/{id}/messages` | Ticket participant or audited oversight reads history | `page, size` | 200 `Page<MessageView>` ordered by message sequence. |
| `POST /support/tickets/{id}/messages` | Creator or assigned Officer sends a reply | `SupportMessageCreate {body?, fileIds?, requestAdditionalInfo?}` | 201 `MessageView`. Require body or an authorised attachment. Only assigned Officer may request info with a nonblank message while IN_PROGRESS. A creator response resumes WAITING_FOR_USER. Reject messages in RESOLVED/CLOSED with 409. |
| `PUT /support/tickets/{id}/conversation/read` | Ticket participant marks messages read | `ReadMarker {throughMessageId}` | 204. Verify message/conversation membership. Move the read marker forward only. |
| `POST /support/tickets/{id}/referrals` | Assigned Officer with referral access submits case intake | `ReferralCreate {caseType, reason, reference?, evidenceIds?, caseIdHint?, expectedVersion}` | 201 `ReferralSummary`. Require IN_PROGRESS, permitted evidence and nonblank reason. Supply a booking reference for WARRANTY or REWORK, a submission reference for VERIFICATION or a suspension reference for SUSPENSION_APPEAL. DISPUTE, FRAUD, SUSPICIOUS_ACTIVITY and POLICY_VIOLATION accept an optional reference. Verify a case hint through Administration. 409 for stale or duplicate referrals. |
| `GET /support/tickets/{id}/referrals/evidence` | Assigned Officer with referral access lists files already attached to the ticket and its messages | `page, size` | 200 page of `{id, fileName, message, createdAt}`. Submission rechecks every file. |
| `GET /support/tickets/{id}/referrals` | Creator, assigned Officer or authorised oversight checks status | `page, size` | 200 `Page<ReferralSummary>` plus `canRefer`. The creator sees identifiers, state, timestamps and any approved update. The assigned officer with a grant and audited reviewers also receive case type, reference, reason, selected file IDs, case ID when linked and referral version. |
| `PUT /admin/support-referrals/{id}/case-link` | Admin validates a link or attaches a case opened in its existing workflow | `ReferralCaseLink {caseId, expectedVersion}` | 200 `ReferralSummary`. Validate case type, requester association and case authority. 409 when superseded or already linked elsewhere. Use the existing case API for decisions. |
| `PUT /admin/support-referrals/{id}/disposition` | Admin synchronises a recorded disposition or return | `{expectedVersion}` | 200 `ReferralSummary`. Uses the referral version. The administrative service supplies the approved update. The officer can then resume the ticket. |

`TicketSummary {id, subject, categoryId, priority, status, createdAt, updatedAt, assigneeId?, firstResponseDueAt?, resolutionDueAt?, overdue?}` is projected by role. `TicketDetail` adds permitted `creatorId, description, version, fileIds, statusHistory, resolution?, conversationId`. `MessageView {id, sequence, senderId, sentAt, body?, fileIds}`. `ReferralSummary {id, ticketId, caseType?, state, createdAt, updatedAt}` may include permitted reason and case reference for officers or administrators. Real-time events reuse authorised subscriptions with `messageId`, `ticketId` and event ID. Authorise history and downloads through the ticket record.

Ticket history uses the version returned in the same response. Entries appear in event sequence order.

- `statusHistory` contains `{status, occurredAt, resolution?}`. A resolution summary remains visible on the original resolution event after work resumes.
- `activityHistory` contains `{sequence, ticketVersion, kind, actorId, oldValue?, newValue?, reason?, resolution?, occurredAt}`. Entries from one edit share a ticket version. Assignment and category values are UUIDs. Referral reasons and audit request IDs stay out of this timeline.

## Help Centre, templates and analytics

| Method and path | Purpose and access | Request | Success and route-specific validation |
| --- | --- | --- | --- |
| `GET /help/permissions` | Signed-in portal users check whether to show editing controls. | — | 200 `{canManage}`. Every management request checks the current grant again. |
| `GET /help/articles`, `GET /help/articles/{id}` | Signed-in portal users read/search published content. Content Officers and authorised Admin can see drafts in management scope. | `q?, categoryId?, scope?, page, size` for list | 200 `Page<ArticleView>` or `ArticleView`. Hide unpublished content from ordinary users. |
| `GET /help/article-categories`, `POST /help/article-categories`, `PATCH /help/article-categories/{id}` | Read active categories. Content Officer manages. | `ArticleCategoryWrite {name, active?}` for writes | 200 list/update or 201 create `ArticleCategoryView {id, name, active}`. Reject duplicate normalised names with 409. |
| `POST /help/articles`, `PUT /help/articles/{id}` | Content Officer drafts or edits article | `ArticleWrite {title, categoryId, content, expectedVersion?}` | 201 or 200 `ArticleView`. Validate content, active category, and version on update. Preserve the published revision while editing. |
| `GET /help/articles/{id}/revisions` | Content Officers and authorised help reviewers only | `page=0, size=20` (1–100) | 200 with revisions newest first, including author, creation time and saved content. |
| `POST /help/articles/{id}/publication` | Content Officer publishes or archives | `ArticlePublication {action, expectedVersion}` | 200 `ArticleView`. Require valid draft for publish. 409 for invalid state or conflicting revision. |
| `PUT /help/articles/{id}/feedback` | User marks whether a published revision helped | `ArticleFeedback {helpful, revision?}` | 204. Replaces the user’s previous response for that revision only. A supplied revision that is no longer live returns 409 `STALE_REVISION`. |
| `GET /support/response-templates`, `POST /support/response-templates`, `PATCH /support/response-templates/{id}` | Officers search active templates. Content Officers create, edit and deactivate. | `q?, categoryId?, active?, page, size` or `TemplateWrite {title, body, categoryId, active, expectedVersion?}` | 200 list/update or 201 create `TemplateView`. Validate category, nonblank text and version on update. Client can edit the prefilled reply. |
| `POST /support/tickets/{id}/feedback` | Ticket creator rates a resolved interaction | `SupportFeedbackCreate {rating, comment?}` | 201 `SupportFeedbackView {ticketId, rating, comment?, submittedAt}`. Require rating 1–5 and eligible state. 409 `FEEDBACK_EXISTS` or `TICKET_NOT_ELIGIBLE`. |
| `GET /support/reporting-categories` | Support reporting Officer or authorised Admin | — | 200 list of `{id, name}` for categories the caller can report on. 403 without an active grant. |
| `GET /support/dashboard`, `GET /support/analytics` | Support reporting Officer or authorised Admin | `from?, to?, categoryId?, priority?` | 200 `SupportMetrics`. Use inclusive UTC dates in YYYY-MM-DD format. Reversed ranges and future dates return 400. Out-of-scope categories return 403. |

Both reporting routes return the same aggregate contract. The admin overview can use `dashboard` without requesting any ticket details.

| Fields | Meaning |
| --- | --- |
| `from, asOf, total, backlog, resolved, resolutionRate` | Optional first creation date, UTC cutoff, creations, tickets still active, tickets ever resolved by the cutoff and percentage resolved. An empty cohort has a null rate. |
| `countsByStatus, countsByPriority, countsByCategory, overdue, upcoming, referrals` | Distributions and number of tickets missing or approaching a target, plus referral submissions. A ticket can have several referrals. |
| `averages, sampleSizes` | Matching keys `firstResponseSeconds, queueWaitSeconds, resolutionSeconds, referralTurnaroundSeconds, satisfaction`. Each key has its own completed-sample count. A missing measurement has a null average and count zero. |
| `ratings, trends` | Counts by star value and daily `{day, created, referrals, ratings, satisfaction}` entries for days with activity in the creation cohort. |
| `recurringIssues, recentActivity` | Counts of repeated fixed topics and up to five ticket events with `{occurredAt, kind, status}`. No ticket identifiers, subjects, messages, reasons or feedback comments are returned. |

`ArticleView {id, title, categoryId, content, status, revision, version, publishedAt?, hasDraft?, helpful?}`. Management reads return the pending draft when one exists, along with the article's lifecycle status. Only management reads and write receipts include `hasDraft`. Only a detail read includes the caller's existing `helpful` response for that revision.

`TemplateView {id, title, body, categoryId, active, version}`. Use existing notification list and read routes. Support event types include creation, assignment, message, status, information request, referral, resolution, closure, feedback request and overdue.

## Recommendations and catalogue

| Method and path | Purpose and access | Request | Success and route-specific validation |
| --- | --- | --- | --- |
| `GET /professionals/recommendations` | Customer retrieves up to ten eligible providers | `categoryId, areaId, startsAt?, endsAt?` | 200 `ProviderResults {items: ProviderSummary[]}`. Valid category/area and both dates or neither. Sort by the recommendation plan. |
| `GET /vacancy-matches` | Professional retrieves suitable open opportunities | `page, size` | 200 `MatchPage`. Read skills using the signed-in profile. Apply published, verified and eligibility gates. |
| `GET /vacancies/{id}/candidate-matches` | Authorised verified Company views eligible candidates for its own vacancy | `page, size` | 200 `MatchPage`. Validate company ownership, publication and candidate visibility policy. |
| `GET /vacancies/{id}/skill-gaps` | Professional compares profile and accessible vacancy | — | 200 `SkillComparison`. Return `INSUFFICIENT_DATA` without derived gaps when inputs are insufficient. |
| `GET /vacancies/{id}/training-recommendations` | Professional retrieves resources for current known gaps | `page, size` | 200 `TrainingResults {dataStatus, resources: Page<TrainingResourceView>}`. Source URLs from the active catalogue. |
| `GET /training-resources`, `POST /training-resources`, `PUT /training-resources/{id}` | Privileged catalogue maintainer or Administrator manages training resources under separately granted catalogue permissions | `q?, skillId?, page, size` or `TrainingResourceWrite {title, provider, url, skillIds, language, costCategory, active, lastReviewedDate, expectedVersion?}` | 200 list/update or 201 create `TrainingResourceView`. Validate URL, active canonical skills on mapping, review date and concurrency. |

`SkillComparison {dataStatus, matchedRequiredSkillIds, missingRequiredSkillIds, matchedPreferredSkillIds, missingPreferredSkillIds}`. `MatchPage` paginates items with vacancy or permitted candidate summary, comparison and eligibility reasons, plus a page-level `dataStatus`. `TrainingResourceView` includes ID, title, provider, URL, mapped skill IDs, language, cost category, active state and last-reviewed date, plus reason and covered gap skills in recommended results.

Translate the reviewed contract into OpenAPI before implementation. Coordinate limits for text, pages, attachments and reporting intervals. Verify errors and lifecycle behaviour against the [SRS](../requirements/Software%20Requirements.md), [entities](Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) and [acceptance scenarios](../requirements/Support%20Acceptance%20and%20Traceability.md).
