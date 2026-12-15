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

- [ ] **FE-006 — Define professional routes.** Map each professional screen to a route and identify the post-sign-in landing route.
- [ ] **FE-007 — Build professional Android navigation.** Add the role's primary navigation and route transitions.
- [ ] **FE-008 — Add route fallback states.** Handle loading, invalid routes, and recoverable navigation errors.
- [ ] **FE-009 — Add protected-route presentation.** Show appropriate sign-in, expired-session, and revoked-access states; keep authorization on the server.
- [ ] **FE-010 — Complete the Work theme.** Apply light/dark theme tokens to professional screens and verify readable contrast.
- [ ] **FE-011 — Build shared form controls.** Provide labeled inputs, buttons, validation messages, and submission/loading behavior.
- [ ] **FE-012 — Build shared content and feedback controls.** Provide status labels, cards, lists, and consistent empty/error/success states.
- [ ] **FE-013 — Add Android sheets and dialogs.** Implement platform-appropriate overlays with clear dismissal and action feedback.
- [ ] **FE-014 — Check Android responsive layouts.** Verify professional screens at the documented mobile/tablet dimensions and text zoom.
- [ ] **FE-015 — Check Android accessibility.** Verify readable labels, control state, focus/interaction behavior, and status announcements.
- [ ] **FE-016 — Complete shared API interaction patterns.** Support configured API URLs, authentication, uploads, pagination, and consistent API errors.
- [ ] **FE-017 — Handle form/API errors safely.** Show server field errors and preserve valid user input where possible.

### C. Professional account and profile

- [x] **FE-018 — Build professional registration preview.** Collect registration details, validate them, and hand the sanitized form into the session-local profile without retaining the password.
- [ ] **FE-019 — Build sign-in and recovery.** Support sign-in, password recovery, and expired/invalid credential states.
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
- [ ] **FE-031 — View work orders.** List and open assigned work with clear booking and job details.
- [ ] **FE-032 — Open customer communication.** Provide the authorized conversation entry for a work order.
- [ ] **FE-033 — Submit completed work and evidence.** Attach completion evidence and show submission/review status and correction requests.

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

- [ ] **FE-045 — Build professional notifications.** List and open notifications with safe navigation to relevant professional screens.
- [x] **FE-046 — Add the professional support entry point preview.** Link to the Help Centre and create a session-local ticket.
- [x] **FE-047 — Build the ticket conversation and feedback preview.** Show the professional's local ticket thread and allow preview replies and resolved-ticket feedback.
- [x] **FE-048 — Hand off booking issues to support preview.** Attach only a known booking's reference/title and show safe ticket status; no administrative case details or live support handoff.

### I. Handoffs, end-to-end verification, and release

- [ ] **FE-049 — Confirm professional API contracts.** Agree request/response shapes with backend owners before live integration.
- [ ] **FE-050 — Integrate quotations and availability with booking.** Verify that slot changes/conflicts and quote updates are reflected in the professional UI and booking handoff.
- [ ] **FE-051 — Integrate certificate verification status.** Connect submission and review outcomes with Zaara's administration workflow.
- [ ] **FE-052 — Integrate career recommendations.** Send recorded skills and display Humaidh's vacancy, skill-gap, and training results.
- [ ] **FE-053 — Integrate the professional support workflow.** Connect the portal's support entry with Humaidh's workflow while preserving role scope.
- [x] **FE-054 — Verify the local professional preview journey.** Exercise registration/profile, verification, quote, schedule, career, work completion, earnings, and support handoffs in feature tests; this does not verify live service integration.
- [ ] **FE-055 — Complete release checks and tracker evidence.** Run shared tests, lint, Android export, and applicable acceptance scenarios; update a tracker item only when its deliverable is verified.

## Frontend preview coverage

The following describes what is runnable in the current client, not completion of a live business workflow:

| Area | Preview coverage | Remaining frontend integration/acceptance |
| --- | --- | --- |
| Account and profile | Validated registration flows into an in-session profile; profile edits and category selection update that profile; dashboard reflects the current profile and sample bookings | Authentication/session protection, persisted account/profile/category data, server errors, and live dashboard data |
| Skills and verification | In-session skill/work-sample management and validated local evidence; verification document selection, validation, local submission preview, and review-status presentation | Durable skill/profile saving, certificate upload progress/retry, and live submission/review updates from Zaara's workflow |
| Requests, quotes and work | Request list/detail previews, validated itemised quote editing, totals, session-only prepared status, and explanations for quote outcome states | Live quote delivery/responses and booking handoff, customer messaging, evidence upload and completion review |
| Schedule and earnings | In-session availability, weekly schedule, booking actions, conflict checks, and rescheduling; completed-job detail, rating, and sample earnings views | Durable availability/bookings and live conflict refresh from Rasheeth's booking service; live job history/ratings/earnings |
| Career | Sample vacancy browsing and application preparation, profile-based match filtering, skill-gap explanations, reviewed training-resource previews, and outage/incomplete/empty states | Live employer/vacancy eligibility, application submission, and recommendation/catalogue APIs from Humaidh |
| Notifications and support | Sample notification deep links, help articles, local tickets/replies/feedback, and booking-reference entry restricted to known booking events; ticket UI shows only the linked booking reference/title | Server delivery/read state, durable support conversation, attachment service and authorised referrals |

These are deliberately labeled previews and do not claim server-side success. Integrations owned by Rasheeth, Humaidh, and Zaara remain handoffs, not work implemented in this Sundhoos frontend.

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

The Sundhoos tracker remains **0/8 complete**. The previews do not persist data or complete the registration/profile/dashboard/category, skills/portfolio, certificate verification, request quotation, availability/booking, completed-work/ratings/earnings, vacancy recommendation/training, or support business deliverables.

### Journey verification evidence

The professional preview journey is covered by 50 Android feature tests and 7 shared-client tests, plus workspace lint and an Android Expo export. The cross-feature test exercises registration/profile sanitization, verification, quotation, schedule, career, work completion, earnings, and support-ticket replies; support tests verify that booking context is limited to a known booking's reference/title. These verify client logic and the navigation bundle, not a live end-to-end service journey: there is no backend/API or Android emulator available in this workspace, and preview state is intentionally in-memory. Live authentication, durable ticket creation/conversation, notifications, booking handoffs, support permissions, and backend error recovery remain unverified integration work.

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
