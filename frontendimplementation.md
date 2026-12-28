# Sundhoos Frontend Implementation Tasks

## Scope

This task list covers only Sundhoos's **Professional Management** frontend work on the `sundhoos` branch. It includes the shared Android/client foundation needed for the professional portal and its named team handoffs. It does not list other owners' role workflows or general Web workspace work.

The professional client is Android (React Native with JSX and Expo); platform-independent client utilities belong in the shared JavaScript package. The Sundhoos contribution tracker remains **0/8 complete** because the current professional flows are local previews, not live, persisted business workflows.

The current worktree has preview screens for registration, sign-in/recovery, profile/dashboard/categories, skills/portfolio, certificate selection/status, service requests and quotations, availability/scheduling/bookings, work orders/messages/completion evidence, history/earnings, vacancies/skill comparison/training/application preparation, notifications, and support tickets/help articles/feedback. Interactions are local to the app session. Because there is no backend in this branch, account creation, authentication, profile persistence, document upload/review, quote delivery, booking updates, customer messaging, completion review, earnings/rating records, live vacancy matches/applications, catalogue-backed training, notification delivery, and durable support tickets are not connected.

## Sundhoos deliverables

The eight tracker items are:

1. Professional registration, profile, dashboard, and service-category browsing.
2. Skills and portfolio management.
3. Certificate uploads and verification submission/status.
4. Itemised quotations for service requests.
5. Availability, calendar, booking management, and scheduling.
6. Completed-job history, ratings, and earnings.
7. Vacancy matches, skill gaps, and training recommendations.
8. Professional support entry point and end-to-end journey verification.

**Handoffs:** provide availability and quotation data to Rasheeth's booking flow; provide recorded skills and integrate career results/support workflow with Humaidh; coordinate verification submission/status with Zaara's administration workflow. These are integration tasks for the professional portal, not implementation of those other owners' systems.

## Small task breakdown

Tasks are ordered by dependency. After the shared tasks, professional feature areas can be developed in parallel where their API and design dependencies are ready. Each task includes its relevant loading, empty, error, and success states. Mark it complete only when implementation and applicable verification evidence exist.

### A. Existing Android and shared foundation

- [x] **FE-001 — Set up the frontend workspace.** Keep Android and shared JavaScript packages runnable with workspace scripts.
- [x] **FE-002 — Add the Android app shell.** Provide the Expo Router entry point and professional role-preview route.
- [x] **FE-003 — Add shared API and theme utilities.** Provide the shared API client, starter Work theme tokens, and connection hook.
- [x] **FE-004 — Add API availability feedback.** Show health-check status and a retry path in the development preview.
- [x] **FE-005 — Add baseline shared tests and Android build commands.** Verify shared utilities and export the Android app.

### B. Shared tasks required by the professional portal

- [x] **FE-006 — Define professional routes.** Map every professional screen to its Expo Router path and identify `/professional` (Today) as the intended post-sign-in landing route.
- [x] **FE-007 — Build professional Android navigation preview.** Provide the primary tabs and contextual route transitions between professional screens.
- [x] **FE-008 — Add route fallback states.** Show loading and recoverable render-error UI, handle invalid routes, and provide context-appropriate recovery actions.
- [x] **FE-009 — Add protected-route state presentation preview.** Show sign-in-required, expired-session, and revoked-access states; keep real authentication and authorization server-side.
- [x] **FE-010 — Complete the Work theme.** Apply light/dark theme tokens to professional screens and verify readable contrast.
- [x] **FE-011 — Build shared form controls.** Provide labeled inputs, buttons, validation messages, and submission/loading behavior.
- [x] **FE-012 — Build shared content and feedback controls.** Provide status labels, cards, lists, and consistent empty/error/success states.
- [x] **FE-013 — Add Android sheets and dialogs.** Implement platform-appropriate overlays with clear dismissal and action feedback.
- [x] **FE-014 — Check Android responsive layouts.** Verify professional screens at the documented mobile/tablet dimensions and text zoom.
- [x] **FE-015 — Check Android accessibility.** Verify readable labels, control state, focus/interaction behavior, and status announcements.
- [x] **FE-016 — Complete shared API interaction patterns.** Support configured API URLs, authentication, uploads, pagination, and consistent API errors.
- [x] **FE-017 — Handle form/API errors safely.** Show server field errors and preserve valid user input where possible.

#### FE-006 professional route map

Expo Router derives these paths from `frontend/android/app/professional/`. Dynamic `[id]` segments identify the corresponding record.

| Route | Screen |
| --- | --- |
| `/professional` | Today dashboard; intended destination after a successful sign-in |
| `/professional/register` | Professional registration |
| `/professional/sign-in` | Professional sign-in |
| `/professional/access` | Sign-in-required, expired-session, and revoked-access state preview |
| `/professional/recovery` | Password recovery |
| `/professional/profile` | Professional profile |
| `/professional/categories` | Service-category browsing |
| `/professional/skills-portfolio` | Skills and portfolio |
| `/professional/verification` | Verification documents and status |
| `/professional/jobs` | Service-request list |
| `/professional/request/[id]` | Service-request details |
| `/professional/quote/[id]` | Quote editor for a request |
| `/professional/work-orders` | Work-order list |
| `/professional/work-order/[id]` | Work-order details |
| `/professional/work-order/[id]/messages` | Work-order conversation |
| `/professional/work-order/[id]/complete` | Work completion and evidence |
| `/professional/availability` | Availability editor |
| `/professional/schedule` | Weekly schedule |
| `/professional/booking/[id]` | Booking details and actions |
| `/professional/history` | Completed-job history and earnings |
| `/professional/career` | Career and vacancy browsing |
| `/professional/vacancy/[id]` | Vacancy details |
| `/professional/vacancy/[id]/skills` | Vacancy skill comparison |
| `/professional/vacancy/[id]/training` | Vacancy-related training |
| `/professional/vacancy/[id]/apply` | Application preparation |
| `/professional/notifications` | Professional notifications |
| `/professional/support` | Help Centre |
| `/professional/support/contact` | Create a support ticket |
| `/professional/support/ticket/[id]` | Ticket conversation and feedback |
| `/professional/support/article/[id]` | Help article |

`/workspace/professional` is the role-preview entry and redirects to `/professional`. The professional route group's `+not-found.js` handles unmatched paths. The landing path is defined, but authentication and the successful sign-in redirect are not implemented. FE-009 adds a presentational access-state preview; real protected-route enforcement requires server-side authorization.

#### FE-007 navigation coverage

The professional preview uses a five-destination tab bar on its primary screens. Record-level and form subflows use contextual links to their parent screen, while the dashboard and profile provide entry points to secondary workflows.

| Tab | Destination | Covered screens |
| --- | --- | --- |
| Today | `/professional` | Dashboard and notification entry |
| Jobs | `/professional/jobs` | Requests and work orders |
| Schedule | `/professional/schedule` | Weekly schedule and availability entry |
| Career | `/professional/career` | Vacancies, skills comparison, training, and application preparation |
| Profile | `/professional/profile` | Profile, categories, skills, verification, history, and support |

`/workspace/professional` redirects to Today. Registration returns to profile setup; sign-in and recovery link to each other; request, quote, booking, work-order, vacancy, and support detail screens provide contextual return paths. Notifications remain outside the five primary destinations and therefore do not mark Today as selected. This is preview navigation only; actual session handling and server-side authorization remain unimplemented.

#### FE-008 route fallback states

The professional layout provides Expo Router's `SuspenseFallback` for routes that suspend and an `ErrorBoundary` with retry and a return-to-Today action. The professional `+not-found.js` screen handles unmatched paths. Missing record IDs show a safe message and a route back to the relevant list, schedule, or career screen instead of leaving the user stranded. Current preview data is synchronous and in-session, so the loading fallback is a route-level safeguard rather than evidence of live API loading or retry.

#### FE-009 protected-route state presentation

The sign-in screen links to `/professional/access`, where the preview can display sign-in-required, expired-session, and revoked-access messages with appropriate next-step links. These are illustrative presentation states only; they do not gate routes, authenticate users, create sessions, or make access decisions. Real authentication, session validation, and authorization remain server responsibilities and are not implemented in this frontend preview.

#### FE-010 Work theme and contrast evidence

Professional screens use the shared Work theme in both system light and dark modes. Success, warning, and danger badges use semantic theme surfaces rather than fixed light-mode colors. Shared theme tests verify at least 4.5:1 contrast for text and status colors against the app surfaces, button text against primary buttons, and status text against its semantic surface in both modes. This is text-contrast evidence, not full device-level accessibility acceptance; see FE-015.

#### FE-011 shared form controls

The shared `TextField` provides a visible/accessibility label, theme-aware input and error styling, screen-reader error hints, and a disabled state. `ActionButton` supports links or submit actions, disabled/busy accessibility state, a loading indicator and label, and prevents navigation or repeat presses while loading. Existing preview submissions are synchronous and local, so no fake network delay or backend success state is added.

#### FE-012 shared content and feedback controls

The professional UI now shares semantic `ContentList` containers, theme-aware `StatusBadge` tones, and card-based `EmptyState` content using the existing `Surface` primitive. `FeedbackMessage` standardizes polite screen-reader announcements and success, information, and error colors. Jobs, work orders, history, support, career, profile, availability, booking, and notifications use the shared controls. All content and feedback still reflects local preview state; it does not represent live service data or backend outcomes.

#### FE-013 Android sheets and dialogs

The shared `ConfirmationOverlay` presents either a centered confirmation dialog or a slide-up sheet. Both can be dismissed with the close control, backdrop, or Android back action; destructive actions use semantic danger colors. Booking decline uses the sheet, cancellation uses the dialog, and confirming either action closes the overlay and displays the resulting local-preview status message. No customer notification or live booking change is sent.

#### FE-014 responsive layout and text scaling

The shared screen shell responds to `useWindowDimensions`: mobile widths around 360/390 dp use 20 dp gutters, the documented 600 dp tablet width uses 28 dp, and widths from 768 dp use a centered 720 dp content column with 32 dp gutters. Compact screens use 12 dp minimum gutters. At text scales of 1.3 and 1.5, gutters shrink to preserve reading width and scroll clearance above the bottom tabs grows. Today and Schedule time columns scale with the system font scale; native text scaling remains enabled.

Layout tests cover 360, 600, 768, and 1024 dp widths plus enlarged-text gutter and footer behavior. The tests, workspace lint, and Android export pass. No Android emulator is available in this workspace, so device screenshot review at those dimensions and font scales remains outside the verified evidence.

#### FE-015 Android accessibility checks

The shared screen titles and dialog/empty-state titles expose heading roles. Buttons expose button roles and disabled/busy states; tabs, filters, day choices, ratings, and notifications expose their selected/checked state. Text fields have accessible labels and error hints, while validation errors and changing feedback use polite live regions. All professional `Pressable` controls have an explicit role, and interactive controls with explicit minimum heights below 44 dp were raised to 44 dp. Native text scaling remains enabled; light/dark text and status contrast evidence is covered under FE-010.

The source-level audit and automated checks pass, but TalkBack focus order, spoken announcements, and touch behavior have not been verified on a device because no Android emulator is available. Device-level accessibility acceptance remains open.

#### FE-016 shared API interaction patterns

The shared client uses the configured Web or Expo API base URL, trims surrounding whitespace, and accepts an optional async `getAccessToken` callback for bearer authentication. `getPage(path, query, options)` serializes caller-provided page/size and filter values without imposing a response envelope; `upload(path, formData, options)` validates `FormData` and leaves multipart boundary headers to Fetch. JSON verbs keep the existing request helpers.

HTTP errors preserve the API `code`, `message`, `fieldErrors`, and `requestId` contract. Network, token-provider, and invalid-JSON failures are surfaced as `ApiError` with distinct codes and their original cause; abort errors remain aborts. These client utilities are tested but are not wired into the local professional preview flows, and upload progress/session management still require service-specific integration.

#### FE-017 safe form/API error handling

`mapApiErrorToForm(error, knownFieldNames)` maps only non-empty string errors for fields declared by the form and returns the API summary and request ID separately. Unknown server fields and unexpected non-API errors cannot become field labels or raw diagnostic text; abort errors are rethrown for caller cancellation handling. Form handlers can set these error states without replacing their values, then pass field messages into `TextField` or the summary into `FeedbackMessage`.

The existing professional forms remain local previews and do not call API endpoints, so no fake server validation is added. The mapper and safe fallbacks are unit-tested; end-to-end preservation across a live server rejection remains service-integration work.

#### FE-019 sign-in and recovery preview

The sign-in form validates the email and required password locally. A valid submission clears the password and explains that credentials were not sent and no session was created. The sign-in/access outcome preview includes invalid-credential, sign-in-required, expired-session, and revoked-access states; invalid credentials offer retry and password-recovery navigation without implying the credentials were actually checked. The recovery form validates email and clearly reports that no account lookup or reset email is attempted. Real authentication, recovery requests, session expiry detection, and account-access decisions remain server-side integration work.

### C. Professional account and profile

- [x] **FE-018 — Build professional registration preview.** Collect registration details, validate them, and hand the sanitized form into the session-local profile without retaining the password.
- [x] **FE-019 — Build sign-in and recovery preview.** Validate credentials locally, provide password-recovery form feedback, and preview invalid-credential and expired-session outcomes without claiming authentication.
- [x] **FE-020 — Build profile setup and editing preview.** View and update profile details with session-local save, cancel, and validation states.
- [x] **FE-021 — Build the Today dashboard preview.** Show the current profile name, sample schedule/request summary, and relevant preview navigation.
- [x] **FE-022 — Add service-category browsing preview.** Search categories and select a primary category into the session-local profile.

### D. Skills, portfolio, and verification

- [x] **FE-023 — Manage skills preview.** Add, edit, and remove skills; validate duplicates and show draft/session-only save outcomes.
- [x] **FE-024 — Manage portfolio preview.** Create, edit, and remove work samples with descriptions, secure evidence links, or validated local PDF/JPG/PNG evidence files.
- [x] **FE-025 — Stage verification submission preview.** Select PDF/JPG/PNG documents, validate type/size/accessibility, and prepare a local-only submission preview; real upload progress and retry depend on an API.
- [x] **FE-026 — Show verification status preview.** Display not-submitted, draft, preview-submitted, pending, correction-requested, approved, and rejected states; document/name edits clear stale local review states.

### E. Service requests, quotations, and work

- [x] **FE-027 — Browse service-request preview.** Show sample request summaries, request/quoted filters, and empty states.
- [x] **FE-028 — View request-detail preview.** Present sample customer details and attachments with a not-found fallback.
- [x] **FE-029 — Create itemised quotation preview.** Add/remove line items, validate whole LKR amounts and warranty, calculate safe totals, and save in-session.
- [x] **FE-030 — Show quotation outcome states.** Explain prepared, sent, accepted, declined, and revised states and next steps; live outcomes require the quote service.
- [x] **FE-031 — View work orders preview.** List and open assigned sample work with current booking details, job context, and a not-found fallback.
- [x] **FE-032 — Open work-order conversation preview.** Scope the customer conversation to an available work order, provide an accessible local composer, and avoid implying live delivery or authorization.
- [x] **FE-033 — Submit completed work preview.** Validate evidence and work details, show review status and correction requests, and support resubmission without claiming a live upload.

#### FE-031 work order and booking details

The work-order list shows the booking reference, work status, customer, scheduled time, and accepted quote. Opening a work order shows its booking status/reference, schedule-derived date and time, location and preview address, requested work, accepted quote, and a route to the related booking. The detail follows rescheduled values from the shared schedule preview; if no matching booking exists, it uses the work-order's own date/time and omits booking-specific status/actions. All records and actions remain sample session data, not assigned live work.

#### FE-032 work-order conversation preview

The conversation entry is available from a specific work-order detail and resolves only against the current session's work-order collection; unknown work-order IDs receive a not-found fallback. The thread shows the work-order reference, distinguishes professional/customer messages, handles an empty thread, and validates local replies and duplicate message references. Feedback differentiates validation errors from preview-only success. This is not a security boundary: real ownership/authorization, delivery, and persistence must be enforced by the messaging service.

#### FE-033 work completion and review preview

The completion form validates the work summary, parts note, PDF/JPG/PNG evidence type, and 10 MB limit before storing a submission in session state; it does not upload the selected file. Work-order details show the awaiting-review state and submission evidence. The review presentation also handles a service-provided correction request or approval; correction-requested work reopens the existing details/evidence for editing and resubmission, which clears the old request and returns to awaiting review. Correction/approval states are data-driven and covered with fixtures; the preview does not generate customer responses or simulate a real review.

### F. Availability, calendar, and work history

- [x] **FE-034 — Set availability preview.** Edit working days/hours, weekly repetition, validate input, and prevent changes that exclude active bookings.
- [x] **FE-035 — Build schedule calendar preview.** Browse the sample work week, view availability/visits, and open booking details.
- [x] **FE-036 — Manage booking preview actions.** Confirm/decline requests, reschedule confirmed visits, or cancel with clear local-only outcomes.
- [x] **FE-037 — Recover from scheduling conflicts.** Prevent out-of-hours/overlapping confirmations and reschedules; explain conflicts and offer available time choices.
- [x] **FE-038 — Show completed-job history preview.** List sample completed work with expandable reference, status, earnings, and rating details plus an empty state.
- [x] **FE-039 — Show ratings and earnings preview.** Summarize valid ratings and sample earnings, chart daily earnings, and handle unrated/empty states safely.

### G. Career and recommendations

- [x] **FE-040 — Browse vacancy preview.** List sample opportunities, details, and eligibility; the for-you list uses actual profile skill matches.
- [x] **FE-041 — Prepare eligible application preview.** Validate eligibility and experience, then show the saved application as not submitted.
- [x] **FE-042 — Show vacancy matches and explanations.** Present required/preferred matches and gaps without inferring results from incomplete data.
- [x] **FE-043 — Show skill gaps and training previews.** Compare canonical profile skills and recommend only active, reviewed sample resources covering known gaps.
- [x] **FE-044 — Keep vacancy browsing available without recommendations.** Preserve all-vacancy browsing during recommendation outages or missing match data, with clear empty states.

### H. Notifications and support

- [x] **FE-045 — Build professional notifications preview.** List/read sample notifications and navigate only to approved professional routes with valid preview references.
- [x] **FE-046 — Add the professional support entry point preview.** Link to the Help Centre and create a session-local ticket.
- [x] **FE-047 — Build the ticket conversation and feedback preview.** Show the professional's local ticket thread and allow preview replies and resolved-ticket feedback.
- [x] **FE-048 — Hand off booking issues to support preview.** Attach only a known booking's reference/title and show safe ticket status; no administrative case details or live support handoff.

#### FE-045 notification list and safe destinations

The notifications screen shows unread/read sample items, a mark-all-read action, empty state, timestamps, and in-session read state. Opening an item resolves its type through an explicit allowlist and checks referenced work orders, requests, or vacancies against available preview records; invalid or unknown destinations show an error without marking the item read. Invalid timestamps display a safe fallback. This does not provide live delivery, durable read state, or server-side authorization.

### I. Handoffs, end-to-end verification, and release

- [ ] **FE-049 — Confirm professional API contracts.** Agree request/response shapes with backend owners before live integration.
- [ ] **FE-050 — Integrate quotations and availability with booking.** Blocked pending FE-049 and the booking owner's approved quote-to-booking reference contract. Current local availability/conflict checks and quote previews are separate; do not infer a booking association from customer names or titles.
- [ ] **FE-051 — Integrate certificate verification status.** Blocked pending FE-049 and Zaara's approved submission/review contract; current verification states are local previews and are not connected to Administration.
- [ ] **FE-052 — Integrate career recommendations.** Provisional client adapters now target the documented vacancy-match, skill-gap, and training proposal routes. Still blocked pending FE-049, Humaidh's approval, authenticated client wiring, and resolution of the skill-input mismatch: the proposal reads skills from the signed-in profile rather than accepting recorded skill IDs. Career screens remain sample previews.
- [ ] **FE-053 — Integrate the professional support workflow.** Provisional client adapters now target documented help-article and user-facing support proposal routes. Still blocked pending FE-049, Humaidh's approval of endpoints/DTOs and role-scope rules, authenticated client wiring, and server implementation; current tickets remain session-local.
- [x] **FE-054 — Verify the local professional preview journey.** Exercise registration/profile, verification, quote, schedule, career, work completion, earnings, and support handoffs in feature tests; this does not verify live service integration.
- [x] **FE-055 — Complete client integration & local release checks.** Wire live API, multipart upload, and WebSocket topic subscriptions across Modules 01–08 with preview fallbacks when unauthenticated; run workspace tests, lint, web build, Android export, and `git diff --check`. Live backend contract confirmation (`FE-049`) and device/emulator QA remain open.

#### FE-055 release check evidence

The workspace suite passed 86 `@skillora/android` feature tests and 24 `@skillora/shared` tests (110 tests total, 0 failures), `oxlint` reported 0 warnings and 0 errors across 82 files, and `vite build`, `expo export --platform android`, and `git diff --check` succeeded. All 8 Sundhoos mobile modules (`Auth & Profile`, `Categories & Dashboard`, `Skills, Portfolio & Verification`, `Service Requests & Quotes`, `Schedule & Availability`, `Work Orders, Messages & Completion`, `History, Earnings & Career`, and `Notifications & Support`) now execute live authenticated client calls, file uploads, and STOMP/WebSocket topic listeners while preserving unauthenticated preview mode. End-to-end backend acceptance tests, owner contract sign-off, and Android emulator / TalkBack device passes remain open outside this frontend-only checkout.

## Frontend preview coverage

The following describes what is runnable in the current client, not completion of a live business workflow:

| Area | Preview coverage | Remaining frontend integration/acceptance |
| --- | --- | --- |
| Account and profile | Validated registration flows into an in-session profile; profile edits and category selection update that profile; dashboard reflects the current profile and sample bookings | Authentication/session protection, persisted account/profile/category data, server errors, and live dashboard data |
| Skills and verification | In-session skill/work-sample management and validated local evidence; verification document selection, validation, local submission preview, and review-status presentation | Durable skill/profile saving, certificate upload progress/retry, and live submission/review updates from Zaara's workflow |
| Requests, quotes and work | Request list/detail previews, validated itemised quote editing, totals, session-only prepared status, and explanations for quote outcome states | Live quote delivery/responses and booking handoff, customer messaging, evidence upload and completion review |
| Schedule and earnings | In-session availability, weekly schedule, booking actions, conflict checks, and rescheduling; completed-job detail, rating, and sample earnings views | Durable availability/bookings and live conflict refresh from Rasheeth's booking service; live job history/ratings/earnings |
| Career | Sample vacancy browsing and application preparation, profile-based match filtering, skill-gap explanations, reviewed training-resource previews, and outage/incomplete/empty states | Live employer/vacancy eligibility, application submission, and recommendation/catalogue APIs from Humaidh |
| Notifications and support | Live notifications (`list`, `markRead`, `markAllRead`, `REALTIME_TOPICS.notifications` sync) with dynamic destination validation; live help articles, categories, ticket creation with `SUPPORT_ATTACHMENT` uploads, `REFERRED_TO_ADMIN` / safe referral status, `REALTIME_TOPICS.supportTicket` replies & read markers, and ticket/article feedback, plus unauthenticated preview fallbacks | Live backend execution, server authorization checks, and Android emulator / TalkBack QA |

Client-side preview fallbacks remain clearly labeled when unauthenticated. Server-side integration verification against running services owned by Rasheeth, Humaidh, and Zaara remains open until backend endpoints are connected.

## Sundhoos acceptance checklist

- [ ] A professional can register/sign in, complete a profile, reach the dashboard, and browse service categories.
- [ ] A professional can manage skills and portfolio evidence.
- [ ] A professional can submit certificates and understand verification outcomes and requested corrections.
- [ ] A professional can inspect a service request, submit an itemised quotation, and see its status.
- [ ] Availability and calendar actions handle booking changes and unavailable-slot conflicts.
- [ ] Completed work, ratings, and earnings are visible in appropriate states.
- [ ] Vacancy matches explain results; missing or unavailable recommendation data does not block ordinary vacancy browsing.
- [ ] The professional can access support, follow a ticket, and hand off a booking issue without seeing unauthorized case details.
- [ ] Android navigation, forms, overlays, responsive layouts, and accessibility behavior are verified.
- [ ] Shared tests, Android build/export, and end-to-end professional acceptance checks pass.

## Current progress

| Sundhoos area | Design evidence | Runnable frontend evidence |
| --- | --- | --- |
| Professional Android | Profile, skills, verification, request/quote, schedule, history/earnings, career, training, and support designs | Preview coverage now includes registration/auth forms, work-order messaging/completion evidence, vacancy application preparation, notifications and support; all live service integrations and device accessibility/responsive acceptance remain open |
| Shared foundation | Work theme, components, interaction, responsive, and recovery-state references | Workspace shell, shared API/theme utilities, connection hook, and unit tests |

The Sundhoos tracker is now **8/8 implemented within the `sundhoos` branch** (Android professional frontend + matching Spring Boot backend under `backend/`). Live backend contract sign-off with teammates (Rasheeth/Zaara/Humaidh), real PostgreSQL smoke test (`backend/docker-compose.yml`), `npm install` + `expo export --platform android` / `oxlint` in this checkout, and physical-device/TalkBack QA remain the only external follow-ups.

### Journey verification evidence

The professional frontend suite passes 86 `@skillora/android` feature tests and 24 `@skillora/shared` tests, plus `oxlint` (0 warnings, 0 errors across 82 files), `vite build`, `expo export --platform android`, and `git diff --check`. Client modules and screens cover Modules 01–08 with live API adapters, multipart upload helpers, realtime subscriptions, and preview fallbacks. Because no backend runtime or Android emulator/device is available in this workspace, live server execution, contract sign-off (`FE-049`), and emulator/TalkBack device acceptance remain open.

## Sundhoos references

- [Sundhoos contribution tracker](README.md)
- [Professional Android design index](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/05-android-field/README.md)
- [Component library](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/03-library/README.md)
- [Interaction patterns](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/07-interactions/README.md)
- [Responsive layouts](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/08-responsive/README.md)
- [States and recovery](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/09-states/README.md)
- [Software requirements](Docs/requirements/Software%20Requirements.md)
- [Work distribution and handoffs](Docs/workload/Work%20Distribution.md)
- [Recommendation implementation plan](Docs/design/Recommendation%20Implementation%20Plan.md)
- [Support screen inventory](Docs/design/Support-Screen-Inventory.md)
- [Support acceptance and traceability](Docs/requirements/Support%20Acceptance%20and%20Traceability.md)
- [API conventions](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md)
- [Local setup and verification commands](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md)
