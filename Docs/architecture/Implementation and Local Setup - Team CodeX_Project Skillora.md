# Skillora implementation and local setup

The scaffold has a Web app, an Android app, shared JavaScript and one Spring Boot API. Both apps have development previews for their roles and a live API connection check. Selecting a preview grants no permissions. Authentication and business workflows are future work.

## Project map

| Path | Responsibility |
| --- | --- |
| [frontend/web](../../frontend/web) | React with JSX and Vite for Support Officer, Administrator and Company |
| [frontend/android](../../frontend/android) | React Native with JSX and Expo for Customer, Professional and Company |
| [frontend/shared](../../frontend/shared) | Platform-independent API code, connection hook, theme tokens and tests |
| [backend](../../backend) | Spring Boot, Maven wrapper, PostgreSQL and Flyway |
| [Design references](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/README.md) | Figma links, PNG exports, role journeys and handoff notes |

Add screens under each client's `src/features` folder and reusable platform controls under `src/components`. Put shared JavaScript in `frontend/shared/src` and expose new entry points in its package manifest. Keep DOM and React Native components in their own apps.

Backend packages under `backend/src/main/java/lk/skillora` follow the [work distribution](../workload/Work%20Distribution.md). Customer, professional, company, support, recommendations and administration are independent areas of the same server. Group controllers, DTOs, services and repositories by feature as functionality is added. Platform contains the health check. Add versioned SQL migrations under `backend/src/main/resources/db/migration`. The first migration seeds five role names without creating login accounts.

## Prerequisites

Use Node.js 24 with npm 11, a JDK 21 with `JAVA_HOME` set, and either Docker Compose or a local PostgreSQL instance. The Maven wrapper downloads Maven on first use. Start an Android Studio emulator with Expo Go compatible with the declared Expo SDK, or use a physical Android device.

The commands below use PowerShell from the repository root. On macOS or Linux, use `sh mvnw` in place of `.\mvnw.cmd` in the backend directory.

## Database and API

1. Copy `.env.example` to `.env` once. Set `DB_PASSWORD` to a local value. Keep this file private and use a simple alphanumeric value for compatibility with both Compose and Java properties.
2. Run `docker compose up -d --wait db`. PostgreSQL 17 listens on localhost port 5432. If the port is in use, update both `DB_PORT` and the port in `DB_URL`. For an existing PostgreSQL database, supply its JDBC URL and credentials instead and skip Compose.
3. Start the server from the backend directory so Spring reads the root `.env` file.

```powershell
Set-Location backend
.\mvnw.cmd spring-boot:run
```

Flyway applies pending migrations at startup. In a second terminal, run `Invoke-RestMethod http://localhost:8080/api/v1/health`. A successful database check returns `{"status":"UP"}`. A database error during a health request returns HTTP 503. If startup fails, check the database is reachable and the credentials match the existing data volume. Changing `.env` does not change an existing database user's password.

Stop the server with Ctrl+C and the database with `docker compose stop db`. The volume retains local data.

### Support ticket intake

Configure the trusted identity provider with the process environment variables `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_ISSUERURI` and `SPRING_SECURITY_OAUTH2_RESOURCESERVER_JWT_AUDIENCES`, or supply the shared Spring `JwtDecoder`. Without a decoder, support requests return 401. The intake API expects an expiring bearer token with an account UUID in `sub` and a `roles` array using the names from the first database migration.

1. Request `GET /api/v1/support/ticket-categories` with a bearer token and select an active category UUID.
2. Send `POST /api/v1/support/tickets` with the same authentication, a JSON body containing `subject`, `description` and `categoryId`, and a unique `Idempotency-Key` header of up to 255 characters. Reuse that key only when retrying the same submission. A successful request returns 201. Changing the submission under the same key returns 409.
3. Customers and professionals can submit personal tickets. A company request also needs `companyId` and a current membership check through `TicketIntakeAccess.CompanyMembership`. Requests requiring an unavailable check return 403. Optional `fileIds` must refer to authorised ticket description uploads.

Run `.\mvnw.cmd test -Dtest=TicketIntakeTest` from `backend` to exercise the API with test identities and transactional fixtures. The test suite defaults to H2. Use `TEST_DB_URL`, `TEST_DB_USER` and `TEST_DB_PASSWORD` only for a disposable PostgreSQL database because Flyway applies migrations on startup.

### Help Centre and template permissions

Migration V15 creates an empty `support_content_access` table. Administration manages these grants independently of ticket queues and oversight. The support security filter checks the bearer identity and current grant on each protected request. Set `active` to false to revoke a grant.

| Request | Required access |
| --- | --- |
| Browse published help and active categories | Signed-in portal user, officer or administrator. The default article scope is `published`. |
| Submit article helpfulness | Customer, professional or company account. The feedback service must verify the published revision. |
| Read help with `scope=management` | Officer with `MANAGE_CONTENT` or administrator with `REVIEW_HELP`. |
| Create or edit categories, articles and templates, publish or archive articles | Officer with `MANAGE_CONTENT`. |
| Search response templates | Officer for active templates (the default). An explicit `active=false` requires `MANAGE_CONTENT`. |

Run `.\mvnw.cmd test -Dtest=ContentAccessTest` from `backend` to test the security filter independently of the controllers.

### Help Centre article categories

Use the same bearer token as for support tickets. Article categories are separate from ticket queue categories.

| Request | Behaviour |
| --- | --- |
| `GET /api/v1/help/article-categories` | Lists active categories in case-insensitive name order. Add `?scope=management` to include inactive categories with the permissions above. |
| `POST /api/v1/help/article-categories` | Send `{"name":"Booking"}` to create an active category or include `"active":false` to start it inactive. Returns 201. |
| `PATCH /api/v1/help/article-categories/{id}` | Send a new name, an active flag or both. For example, `{"active":false}` hides the category from the default list while retaining its ID and article references. Returns 200. |

Each category contains `id`, `name` and `active`. Blank names and empty updates return 400. Names must be unique after trimming and lowercasing, including inactive categories. A duplicate returns 409 with `CATEGORY_EXISTS`. Reactivate the original category to reuse it.

### Create a Help Centre draft

With an officer token and an active `MANAGE_CONTENT` grant, send `POST /api/v1/help/articles` with JSON. Replace the example category ID with one from the active category list.

```json
{
  "title": "Book a visit",
  "categoryId": "759ce514-91d9-4d40-b24b-8ad3cd02c3e5",
  "content": "Choose a date and confirm the time."
}
```

A successful request returns 201 with the article ID, trimmed title and content, category ID, `DRAFT` status, revision 1 and the stored `version`. Keep the returned version for later edits. The server derives the author from the token. The article remains unpublished.

Missing or blank text, unknown or inactive categories and extra fields such as `status` or `expectedVersion` return 400. Run `.\mvnw.cmd test -Dtest=ArticleCreationTest` from `backend` to check draft creation and rejected requests.

### Edit, publish or archive an article

Send the draft fields and `expectedVersion` to `PUT /api/v1/help/articles/{id}`. Each save appends an immutable revision. Content officers and authorised reviewers can inspect `GET /api/v1/help/articles/{id}/revisions?page=0&size=20` in newest-first order.

Send `{"action":"PUBLISH","expectedVersion":1}` to `POST /api/v1/help/articles/{id}/publication`, replacing the example version with the latest returned version. The saved draft becomes visible only if its category is still active. Use `ARCHIVE` on the same route to hide a live article and keep any pending draft. A stale version or invalid transition returns 409. Successful actions record the affected revision and acting officer in `article_publication_audit` within the same transaction.

### Find Help Centre articles

`GET /api/v1/help/articles?q=booking&page=0&size=20` searches published titles and content. Add `categoryId` to restrict results. Search ignores case and matches literal text. Pages start at zero and accept 1–100 items. `GET /api/v1/help/articles/{id}` returns the same published revision. Drafts and archived articles return 404 in this scope.

With management permissions, add `scope=management` to either request to see pending drafts and archived articles. Management lists show one entry per article, ordered by latest change. Ordinary lists use publication time so editing a draft cannot move its live article in search results.

### Rate a help article

As a customer, professional or company user, send `PUT /api/v1/help/articles/{id}/feedback` with `{"helpful":true,"revision":1}` using the revision from the article detail. Success returns 204. Repeating the request replaces only your choice for that revision. The optional revision check returns 409 if the article has changed since you read it. Fetch the detail again before submitting a new choice. An archived or unpublished article returns 404.

### Manage response templates

As an officer with `MANAGE_CONTENT`, get an active ticket category ID from `GET /api/v1/support/ticket-categories`. Send `POST /api/v1/support/response-templates` with `title`, `body`, `categoryId` and a boolean `active`. The server records the managing account. Success returns 201 with a template ID and version.

Send `PATCH /api/v1/support/response-templates/{id}` with the last `expectedVersion` and at least one changed field. For example, `{"active":false,"expectedVersion":0}` retires a template at version zero. An outdated version returns 409 with `STALE_TEMPLATE`. A disabled ticket category prevents activation. Retiring a template preserves previously sent replies.

Use `GET /api/v1/support/response-templates` to search active templates by title or body with `q`, optional `categoryId`, `page` and `size`. Content managers can request `active=false` to find retired templates. On an assigned ticket, **Use a template** starts with the ticket category and lets you switch to all categories. Selecting a result appends its text to the reply. Review and edit the text before using **Send reply**.

### Protected support attachments

Use the same bearer token for uploads, linking and downloads. Send one multipart field named `file` per upload.

1. Before ticket creation, use `POST /api/v1/support/attachments`. Include the multipart field `companyId` when acting for a company. For a reply, use `POST /api/v1/support/tickets/{id}/attachments` instead. The server derives the company from the ticket.
2. A successful upload returns 201 with `id`, `fileName`, `contentType` and `size` in bytes. Include the returned ID in `fileIds` when creating the ticket or sending the message. Each file must belong to the sender and match the company and intended use. Message files also require the same ticket.
3. Use `GET /api/v1/support/tickets/{id}/attachments/{fileId}` to download a linked file. The creator and current assignee must still have conversation access. Unlinked files and files outside the caller's access return 404. Resolution and closure preserve downloads but block new message uploads.

Development defaults allow PNG, JPEG and PDF files up to 5 MB. Set `UPLOAD_MAX_FILE_SIZE` and `UPLOAD_MAX_REQUEST_SIZE` to adjust Spring's multipart limits. The request limit defaults to 6 MB to allow for form fields. Filenames must start with a letter or number and have at most 150 characters. The server checks the extension, media type and file signature. Malware scanning is outside this implementation.

Migration V9 stores uploads in the private `support_file_asset` table until shared file storage is available. Unlinked uploads remain in the database pending a retention policy. Run `.\mvnw.cmd test "-Dtest=TicketAttachmentTest,TicketWorkflowTest"` from `backend` to verify permissions and file transfers.

### Reading support tickets

Use the same bearer token for both reads. The account comes from the token. A company ticket also requires current authority to represent its company, even when the requester created it.

- `GET /api/v1/support/tickets` defaults to `scope=mine`. It returns `items`, `page`, `size` and `totalItems`. Pages start at zero and default to 20 items, with a maximum of 100. Results sort by most recent update, then by ticket UUID. Filter by `status`, `priority` or `categoryId`, and use `q` for a case-insensitive subject search.
- `GET /api/v1/support/tickets/{id}` returns the current ticket, attachment IDs and ordered status changes for the authorised requester or currently assigned support officer. Missing and inaccessible tickets both return 404. Only the assigned officer receives the activity timeline.

#### Ticket conversation summary

Use `GET /api/v1/support/tickets/{id}/conversation` with the ticket ID and a bearer token. The creator or currently assigned officer must also be a participant in the linked support conversation. Missing tickets and conversations outside the caller's access both return 404.

The response includes the conversation `id`, `ticketId` and the caller's `unreadCount`. Only messages from other senders after the caller's last read sequence count as unread. The optional `lastMessageAt` is the UTC timestamp of the final message in sequence order. An empty conversation has zero unread messages and omits the timestamp. Reading this summary leaves the read position unchanged.

Run `.\mvnw.cmd test -Dtest=TicketConversationAccessTest` from `backend` to check metadata and access after reassignment or company membership revocation.

#### Marking ticket messages as read

Send `PUT /api/v1/support/tickets/{id}/conversation/read` with a bearer token and the ID of the last message the caller has seen. Use the message's `id` from history.

```json
{
  "throughMessageId": "60a10f13-69fd-4e69-9c49-0a107c39e78a"
}
```

The server marks messages through that sequence as read for the caller only. A successful request returns 204 with no body. Repeating a request or sending an earlier message ID also returns 204 and keeps the furthest read position. Missing or malformed IDs return 400. Unknown messages, messages from another conversation and inaccessible tickets return 404.

Fetch the conversation summary again to see the updated `unreadCount`. Later incoming messages stay unread until the caller advances the marker.

#### Reading ticket message history

Use `GET /api/v1/support/tickets/{id}/messages?page=0&size=20` with a bearer token. The same participant checks apply as for the conversation summary. History remains available after resolution and closure. Reading a page leaves the caller's unread count unchanged.

Pages start at zero and default to 20 messages. Choose a size from 1 to 100. The response contains `items`, `page`, `size` and `totalItems`. Each item matches the send receipt described below. Messages appear in ascending sequence order, so new replies append to the end even if timestamps differ. A page past the end has empty `items` and still reports the conversation's total.

#### Sending a ticket message

Use `POST /api/v1/support/tickets/{id}/messages` with a bearer token and a new `Idempotency-Key` of 1–255 nonblank characters for each message. The same conversation access rules apply on every request, including retries.

```json
{
  "body": "Which date did you book?",
  "requestAdditionalInfo": true
}
```

Only the assigned officer can set `requestAdditionalInfo` to true. This requires text and moves an `IN_PROGRESS` ticket to `WAITING_FOR_USER`. The creator's next reply resumes work. Each status change and its message are saved together. Resolved and closed tickets reject new messages with 409.

For an ordinary reply, omit the flag. Supply nonblank `body` text, a list of distinct authorised message upload UUIDs in `fileIds`, or both. Unauthorised file references return 403.

A successful send returns 201 with `id`, `sequence`, `senderId`, `sentAt`, optional `body` and ordered `fileIds`. Retry the same request with the original key to receive the same receipt. Reusing the sender's key for a different ticket or content returns 409.

Run `.\mvnw.cmd test -Dtest=TicketMessageTest` from `backend` to check sending, access, validation and concurrent retries.

#### Live ticket messages

1. Open a same-origin WebSocket at `/api/v1/support/ws` using STOMP 1.2. Use `wss` outside local development. The HTTP upgrade alone grants no ticket access.
2. Supply `Authorization: Bearer <access-token>` in the STOMP `CONNECT` frame. Keep tokens out of URLs. Wait for `CONNECTED` and subscribe to `/topic/support/tickets/{id}` with the ticket's canonical UUID.
3. Send replies through the existing HTTP message endpoint. After a new message commits, subscribers receive a JSON object with `eventId`, `ticketId` and `messageId`. The sender can also receive this event. Merge by message ID and fetch the authorised history and conversation summary to update the screen.
4. On reconnect, authenticate and subscribe again, then refresh history and unread counts. The in-process Spring broker serves one backend instance and keeps no offline event backlog. The database holds the messages and read markers.

The server checks the bearer token, current assignment, participation and applicable company membership on subscription and before delivery. A denied subscription, direct STOMP send or failed delivery check closes the socket with code 1008. The JWT decoder must reflect role revocation for a previously issued token to lose its role before expiry. The local tests use a test decoder for this check.

Run `.\mvnw.cmd test "-Dtest=TicketSocketTest"` from `backend` to exercise live connections against a loopback server.

#### Rating a ticket

As the creator of a RESOLVED or CLOSED ticket, send `POST /api/v1/support/tickets/{id}/feedback` with `{"rating":5,"comment":"That fixed it."}`. The rating must be an integer from 1 to 5. Blank or omitted comments are discarded. The server checks current company access and locks the ticket for the eligibility check. Success returns 201 and a receipt, also available on the creator's ticket detail. Reopening and resolving the same ticket does not reset the one-rating limit.

#### Ticket clocks and deadline notifications

The server uses UTC and elapsed calendar time. The development defaults in `backend/src/main/resources/application.properties` can be overridden with Spring properties such as `support.timing.targets.high.response=3h`.

| Priority | First response | Resolution |
| --- | --- | --- |
| Urgent | 1 hour | 8 hours |
| High | 4 hours | 24 hours |
| Medium | 8 hours | 48 hours |
| Low | 24 hours | 72 hours |

Changing priority applies the new targets to time already spent. A running clock enters the warning window when its remaining time reaches `support.timing.upcoming-percent` (20 by default). At the due time the ticket becomes overdue. An overdue ticket counts once even when both clocks have expired.

Officer queues include `firstResponseDueAt`, `resolutionDueAt`, `upcoming`, `overdue` and `resolutionPaused`. Ticket details include a `timing` object with these fields, completed durations in seconds and the current resolution cycle. A null measurement means it has not been observed. A null deadline means that clock is stopped or paused.

First response uses the earliest support message from an officer, including a request for information. Queue wait ends at first assignment. The resolution clock excludes WAITING_FOR_USER and REFERRED_TO_ADMIN until work resumes. Reopening starts a new resolution clock and keeps the first resolution for reporting.

The notification scheduler checks assigned tickets every minute by default. Configure `support.timing.poll-delay` to change this. A missed target has a stable event ID per ticket, clock and cycle. The worker rechecks eligibility while holding the ticket lock. Unassigned tickets show warnings in the queue and become eligible for notification once assigned.

#### Support reporting and the administration overview

Migration V21 creates `support_reporting_access` without default grants. Administration supplies the account ID, role name (`CUSTOMER_SUPPORT_OFFICER` or `ADMINISTRATOR`) and ticket category ID. Officers must also have an active `support_queue_access` row for the same category. These grants authorise aggregates only. The ticket oversight and queue management permissions remain independent.

Open `/support/connect` in the web app and connect as an officer. The queue shows the next running deadline in local time. Visible queues refresh every minute and when the tab regains visibility. Claim a ticket to see both clocks in its details. Requesters can see timing on their own tickets on web and Android.

Officers with reporting access see **Dashboard** and **Reports**. Dashboard covers all permitted tickets. Reports starts with the last 14 UTC dates including today. Apply a date range, category or priority, then choose tickets, referrals, ratings or average rating under **Daily trends**. Expand **Daily table** for exact values. Refresh to check for new activity or updated grants.

Use the signed-in account's bearer token for `GET /api/v1/support/reporting-categories` to list permitted filters. Fetch `GET /api/v1/support/dashboard` for the overview or `GET /api/v1/support/analytics?from=2025-03-10&to=2025-03-16&priority=HIGH` for a filtered period. Both use the [same aggregate fields](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md#help-centre-templates-and-analytics). The dashboard can feed the administration portal without access to private ticket details.

With no dates, the report includes all permitted tickets through now. Filters select tickets created during the inclusive UTC date range. Past reports use status, priority and category at the end of that period. Tickets must be in scope both now and at the cutoff. The server excludes later replies, ratings and referrals. Daily activity is grouped by the date of each creation, referral or rating within this cohort.

Resolution rate counts each ticket that reached resolution by the cutoff once, including tickets subsequently reopened. Backlog counts currently unfinished tickets at the cutoff. First resolution excludes pauses. Referral turnaround measures submission to recorded return, independently of when the officer resumes. Satisfaction uses only support feedback.

Recurring issue counts use fixed English keyword groups in ticket subjects for sign-in and recovery, uploads, notifications and reliability. A topic appears after two matching tickets. Topics can overlap and are indicative. The API never returns the matching text.

#### Ticket notification delivery

Migration V10 adds a private support outbox and in-app inbox. A ticket change or message queues its notification in the same database transaction. The worker processes up to 50 due items per poll, by default every five seconds. Each successful delivery inserts the inbox entry and removes the pending row in one transaction. A failed delivery stays queued. Retry delays start at five seconds and double up to five minutes.

The creator receives an intake confirmation. Assignment notifies the creator and new officer. Replies go to the other participant when assigned. An information request replaces the generic message alert, and the creator's answer produces one reply alert when work resumes. Other status changes notify the other participant. Resolution also prompts the creator for feedback once per ticket. The deadline tracker can call `TicketNotifications.overdue` with a stable missed-target ID and the assigned ticket.

Use `support.notifications.poll-delay` to change the interval or set `support.notifications.scheduling-enabled=false` to pause the worker. Ticket writes continue to queue deliveries while it is paused. The current delivery target is the support database inbox. Shared notification routes, email and push delivery are outside this implementation.

Migration V11 records each source event once per channel, including events already pending or delivered under V10. Replaying an event preserves the original recipients and read state. Before delivery the worker checks the current ticket participants and company membership. A revoked delivery is discarded. A failed lookup that raises an exception is retried.

#### Reading support notifications

Use a bearer token for all three routes. The API derives the account and roles from the token. Notifications are visible only to their recipient while they have access to the support conversation. This applies before counting and paging. Another participant cannot read the recipient's inbox entry.

- `GET /api/v1/support/notifications?page=0&size=20` lists the newest accessible notifications first. Page size is 1–100.
- `GET /api/v1/support/notifications/{id}` returns `id`, `ticketId`, `kind`, `createdAt` and `read`. Open the ticket through the usual ticket endpoint, which checks access again.
- `PUT /api/v1/support/notifications/{id}/read` returns 204 and preserves the first read time on retries. Reading an alert leaves the message unread count unchanged.

Missing and inaccessible notifications return 404. Run `.\mvnw.cmd test "-Dtest=TicketNotification*Test"` from `backend` to check delivery, replay protection and recipient access.

#### Administrative oversight

Migration V12 creates an empty `support_oversight_access` table. Administration owns the grants. Each read needs the `ADMINISTRATOR` role and an active row for the account, ticket and requested purpose. Revoking the row takes effect on the next request. A queue-management grant does not confer oversight.

Include the bearer token and both headers on every oversight request. Keep the reason out of the URL.

```http
GET /api/v1/support/tickets?scope=oversight&page=0&size=20
X-Oversight-Purpose: REFERRAL
X-Oversight-Reason: Review evidence for case 123
```

Use `AUDIT` or `REFERRAL` with a nonblank, single-line reason of at most 500 characters. The list applies grants before filtering, counting and paging. It uses the limited queue summary. Use the same headers on the existing ticket detail, conversation summary, message history and linked attachment GET routes. Officer activity stays private. Observers have no read marker and see an unread count of zero. Oversight grants no ticket changes, replies, uploads, notification access or live subscriptions.

Invalid context returns 400. A missing role or a list request without matching grants returns 403. Missing and inaccessible individual records return 404.

Migration V13 records each authorised read in `support_oversight_audit` with a request UUID, administrator, time, operation, purpose, reason and optional download file ID. `support_oversight_audit_ticket` identifies only the tickets returned by that request. An empty page has an event with no targets. Use a case reference in the reason and keep private content out of it. The transaction must save the audit before releasing the response. An audit write failure returns 503 with `OVERSIGHT_AUDIT_UNAVAILABLE`. Ordinary participant requests omit the oversight headers and remain independent.

Run `.\mvnw.cmd test "-Dtest=TicketOversightTest"` from `backend` to verify the access rules with a test recorder.

#### Officer queues

Officers with the `CUSTOMER_SUPPORT_OFFICER` role use the same ticket list endpoint and pagination rules. Choose a scope explicitly.

| Request | Visible tickets |
| --- | --- |
| `GET /api/v1/support/tickets?scope=queue` | All assignments in categories granted to this officer |
| `GET /api/v1/support/tickets?scope=queue&assignment=unassigned&page=0&size=7` | First seven unassigned tickets in the permitted categories |
| `GET /api/v1/support/tickets?scope=assigned` | Tickets currently assigned to this officer, independent of shared queue grants |

Both officer views accept `status`, `priority`, `categoryId` and `q`. Search matches the ticket UUID or category name. Queue summaries include the assignment and ticket version. Subject, requester details and conversation content stay private. In the shared queue, use one of `assignment=assigned`, `assignment=unassigned`, `assignment=me` or `assigneeId=<officer UUID>` to narrow the results.

The current integration uses one `support_queue_access` row per officer and category. Administration owns grants and revocations. Migration V4 grants no access by default. A shared queue request without any grants returns 403. Queue visibility alone does not allow an officer to open a ticket.

Run `.\mvnw.cmd test -Dtest=TicketQueryTest` from `backend` to verify retrieval and access checks.

#### Claiming a ticket

An officer with access to the ticket category can claim an unassigned `OPEN` or `REOPENED` ticket. Send `PUT /api/v1/support/tickets/{id}/assignment` with the queue item's current version. Omit `officerId` to claim it for the signed-in officer. The optional reason is stored in the assignment audit record.

```json
{"expectedVersion": 0}
```

Success returns 200 with the updated `ASSIGNED` ticket. A stale version, existing assignee or simultaneous losing claim returns 409 with `ASSIGNMENT_CONFLICT`. Refresh the queue before deciding whether to try again. The assignment, status history and conversation membership commit together.

Run `.\mvnw.cmd test -Dtest=TicketClaimTest` from `backend` to exercise two officers claiming the same ticket version in separate transactions.

#### Assigning and transferring tickets

Use `PUT /api/v1/support/tickets/{id}/assignment` with the target officer's UUID, the ticket's current version and an optional audit reason.

```json
{"officerId": "d21565fe-3c62-45db-aa9f-6b2720d88a35", "expectedVersion": 1, "reason": "Shift change"}
```

Migration V5 adds `active` and `can_manage_queue` to each category grant. Administration maintains these grants and must deactivate them when an officer loses eligibility. Management is off by default. Assigning another officer or transferring an existing assignment requires an active management grant for the category. The target must have an active grant in that category. An omitted officer ID always requests a self-claim.

Initial assignment moves an unassigned `OPEN` or `REOPENED` ticket to `ASSIGNED`. Transfers preserve the current status and update conversation membership and audit history together. Finished tickets, unchanged assignments and stale versions return 409. The new assignee can open the ticket. A manager assigning someone else receives a queue summary and gains no private conversation access.

Run `.\mvnw.cmd test -Dtest=TicketAssignmentTest` from `backend` to check management permissions, transfers and audit records.

#### Changing priority and category

Send `PATCH /api/v1/support/tickets/{id}` with the current `expectedVersion` and at least one change. Use `LOW`, `MEDIUM`, `HIGH` or `URGENT` for priority and an active category UUID for `categoryId`. Omitted fields keep their current values.

```json
{"expectedVersion": 1, "priority": "HIGH", "reason": "Appointment starts today"}
```

The assigned officer or a manager of the current queue can edit an active ticket. Moving categories requires the current assignee to be eligible for the destination if there is an assignee. A manager acting on someone else's ticket or on unassigned work must manage both queues. The ticket keeps its status and assignment. Both edits commit together under one version, with separate audit entries for the fields that changed. Only the assignee receives private ticket details.

Refresh the ticket after a `409 STALE_TICKET` response. Resolved and closed tickets require reopening before triage. Run `.\mvnw.cmd test -Dtest=TicketTriageTest` from `backend` to verify the rules.

#### Changing ticket status

Send `POST /api/v1/support/tickets/{id}/transitions` with the current ticket version. For example, the assigned officer can resolve an `IN_PROGRESS` ticket with this request body.

```json
{
  "to": "RESOLVED",
  "expectedVersion": 2,
  "resolution": "Restored the missing booking."
}
```

The assigned officer can start or resume work, resolve a ticket with a nonblank summary, and close a resolved ticket. Resuming from `WAITING_FOR_USER` manually requires a `reason`. Only the creator or assigned officer can reopen a resolved or closed ticket, and both must give a `reason`. Set `TICKET_REOPEN_WINDOW` to a duration such as `7d` (the development default pending team approval). Closing does not extend the window, which starts at the latest resolution.

Use the assignment endpoint for claims and transfers. Information requests, creator replies and referrals use the transaction hooks in `TicketLifecycleService` when their respective services save the message or referral. Only the latest referral can release a referred ticket.

#### Appeals when sign-in is blocked

Open `/support/appeal` on web or choose **Appeal a suspension** in Android Help Centre. The Android suspended entry also opens this form. Enter the account email, suspension reference and grounds. Add an optional PDF, PNG or JPEG, review the details and choose **Submit appeal**. The form sends no bearer credentials. Acceptance means the submission is awaiting verification.

Administration must connect its trusted ownership workflow to the Java service `SuspensionAppeals`. Use `pending(page, size)` to obtain a verification request. Independently verify ownership, the suspension reference, account role and company before calling `confirm(id, verifiedOwner)`. Supply the verifying actor's ID. Never expose these methods through the public form. Confirmation creates one Account and profile ticket and transfers the validated evidence in the same transaction. Company membership is checked again when reading status.

Deliver the returned random code only through the owner's verified channel. The database retains a digest. The development lifetime defaults to seven days from verification and can be set with `support.appeals.code-lifetime`. The **Check an existing appeal** form accepts the code and shows only ticket state, referral state and the authorised update. Sending verification messages, contact delivery and suspension decisions belong to the identity and administrative integrations. Until connected, submissions remain pending. Configure request throttling and retention for unverified evidence before public deployment.

#### Administrative referrals

Administration provisions `support_referral_access` by officer account ID. An active grant and current assignment are both required. Use `GET /api/v1/support/tickets/{id}/referrals` to check `canRefer`. Submit from IN_PROGRESS using the ticket version. The example refers a booking for review.

```json
{"caseType":"REWORK","reason":"Customer reports the repair failed","reference":"B17","evidenceIds":[],"expectedVersion":2}
```

Selected files must be attached to this ticket or one of its messages. Submission, the ticket transition, audit and notification commit together. The creator receives a safe summary. Administrative reads require the same oversight headers and grant as ticket detail and are audited as detail reads.

Without a case hint the referral enters PENDING. Administration supplies a `ReferralCases` bean that checks the case type, requester, company, actor authority and reference, and saves its typed link in the same transaction. A rejected hint rolls back intake. A missing integration returns 503 for links and disposition sync. Pending intake still works.

For an administrator with an active REFERRAL oversight grant on this ticket, use the referral version on `PUT /api/v1/admin/support-referrals/{id}/case-link` and `PUT /api/v1/admin/support-referrals/{id}/disposition`. Only the administrative service can supply a recorded return or an outcome cleared for release. A return can precede a link. The assigned officer resumes via the usual ticket transition. No decision or account change is made by Support.

Successful requests return updated ticket details. A stale version returns `409 STALE_TICKET`. A disallowed move returns `409 INVALID_TICKET_TRANSITION`. Run `.\mvnw.cmd test -Dtest=TicketLifecycleTest` from `backend` to verify the [lifecycle rules](../requirements/Software%20Requirements.md#ticket-lifecycle).

#### Ticket history and concurrent updates

The requester and current assignee can read `statusHistory`, including past resolution summaries. The assignee also sees `activityHistory` with creation, assignment, status, category and priority changes. Queue access alone grants neither history. Both lists stop at the ticket version returned in the response.

Send that version as `expectedVersion` when updating the ticket. If two edits compete, the first successful update locks the ticket row until its changes and history commit together. The other edit returns 409. Refresh the ticket before deciding whether to retry. Migration V7 prevents a second event of the same kind for a single ticket version.

Run `.\mvnw.cmd test -Dtest=TicketHistoryTest` from `backend` to check history visibility, competing edits and rollback.

## Web and Android

Install the frontend workspaces once from `frontend`. Open a separate terminal in that directory for each app.

```powershell
Set-Location frontend
npm ci
npm run web
```

Open the URL printed by Vite. Web requests to `/api` go through the development proxy to port 8080. To change the target, set `API_PROXY_TARGET` in `web/.env` to the backend origin. Production hosting must route `/api` to the backend or set `VITE_API_BASE_URL` to an API URL ending in `/api/v1` at build time.

```powershell
Set-Location frontend
npm run android
```

The emulator reaches the host through `http://10.0.2.2:8080/api/v1`. For a physical device, set `EXPO_PUBLIC_API_BASE_URL` in `android/.env` to a reachable HTTPS API URL ending in `/api/v1`. Run `npm exec -w @skillora/android -- expo start` and scan the QR code. Restart Metro or Vite after configuration changes. Public client variables are included in the app bundle.

### Connecting the ticket screens

Both previews work without the API. For live data, start Spring Boot with the trusted JWT decoder described under ticket intake. Use test accounts and keep tokens out of environment files, public settings and URLs.

1. In a development build, choose **Connect to ticket API** from the web sidebar or Android Help Centre. The web form is also available at `/support/connect`. Supply a short-lived development access token. The connection is held in memory. Reloading clears it.
2. Use **My tickets** on web or the requester view on Android to create a ticket. For company submissions, select **Company** on web or start Expo with `EXPO_PUBLIC_SUPPORT_ROLE=company` and supply the company UUID. Spring checks current membership. Company submissions require the shared membership service.
3. Connect as an officer in a separate browser tab. **All tickets** requires queue access. Claim a ticket to see its details. **Assigned to me** lists all your assignments and **Inbox** starts with work in progress. Use the assignment drawer to claim or transfer, then save priority and category separately. Transfers use the target account UUID until an officer directory is available.
4. Resolve the ticket and refresh the requester view to see the resolution or reopen with a reason. After a version conflict the client refreshes without replaying the write. Retrying an unchanged creation form reuses its idempotency key.

For integration with shared sign-in, pass `session` and `onSignOut` to the platform's `App`. The session supplies `accountId`, a stable `getAccessToken()` function, optional `name` and `companyId`, and either the web `officer` flag or Android requester `role` (`customer`, `professional`, `company`). Spring authorises every request. The development token form is separate from production authentication.

Open a connected ticket to read earlier replies, attach a PDF, PNG or JPEG, or download a linked file. Each submission can upload one file. On Android, choose a destination folder to save a download. With work in progress the assigned officer can select **Request more information** and send a question. The creator's reply resumes work.

Proxy WebSocket upgrades on `/api/v1/support/ws` alongside HTTP. Both clients refresh the open conversation after subscribing, receiving a message or reconnecting. A 30-second refresh covers missed events. Marking a page read advances through its last displayed message. The web bell and Android notifications list refresh every 15 seconds and show unread counts for the current page. Opening an alert checks recipient access again and marks only the alert read.

Open an assigned ticket in progress on web. With referral access, choose **Refer to Administration** and enter the reason and any required reference. Verified appeals already have their case type and reference. Choose only the needed files, then submit. The latest referral controls **Resume work** even when viewing older referrals. Web and Android requesters see the state, date and any approved update in **Referral updates**.

In the connected web **Help centre**, officers with `MANAGE_CONTENT` can manage categories, save drafts, review revisions and publish or archive articles. **Templates** uses ticket categories. Managers can edit and retire templates or switch to **Inactive** to reactivate them. The client reads `GET /api/v1/help/permissions` for the editing controls. The API checks each operation independently.

Requesters on web and Android can search published guidance, open an article and choose **Yes** or **No** to rate that revision. Open a resolved or closed ticket to give a score from 1 to 5 and an optional comment. Refresh to see the saved rating.

## Verification

```powershell
Set-Location frontend
npm test
npm run build:web
npm run bundle:android
Set-Location ../backend
.\mvnw.cmd verify
```

The Web build writes to `frontend/web/dist`. The Android export writes a JavaScript bundle to `frontend/android/dist`. Installing a signed APK requires a native Android build. Maven produces the executable JAR under `backend/target`. Backend tests start the HTTP server on a random port and use an isolated H2 database in PostgreSQL compatibility mode. Run PostgreSQL-specific integration tests against PostgreSQL as the data model evolves.

## Delivery sequence

| Stage | Deliverable | Evidence to collect |
| --- | --- | --- |
| Foundation | Role and capability contracts, ticket/referral states, exposed identifiers, fixtures and owner handoffs | Reviewed SRS, API and data contract, approved authority matrix and local startup after implementation |
| Support slice | Ticket intake, queue and claims, detail, chat, status history, basic dashboard and administrative referral | Independent role-to-role demo with recommendations disabled, including denial checks |
| Support operations | Help Centre, templates, notifications, deadline tracking, feedback, dashboard and reports | Reconnect, duplicate, timing, content and analytics checks on seeded records |
| Recommendation integration | Provider discovery, vacancy/candidate matches, skill gaps and training resources | Deterministic ties, eligibility, incomplete data, real catalogue links and graceful unavailability |
| Review and demo | Cross-portal regression, role separation, recovery and documentation handoff | Repeatable setup, reviewed acceptance results and team/supervisor decisions |

## Verification plan

Use Spring Boot integration tests against real PostgreSQL for concurrent claims, transitions and referral/feedback uniqueness. Exercise authorised and denied reads for REST, real-time and file access. Check browser flows for each role, with cross-company records and revoked assignment/membership fixtures. Test entitlement changes during a live support conversation and reconnect against saved history. Review rollout with the existing Administrator case owner.

Use the [acceptance and traceability plan](../requirements/Support%20Acceptance%20and%20Traceability.md) for scenario coverage.
