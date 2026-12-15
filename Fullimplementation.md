# Skillora — Full Implementation Specification (Rasheeth · Customer Service Module)

**Owner:** M F A Rasheeth (`245084M`)  
**Branch:** `rasheeth`  
**Module:** Customer Service  
**Last Updated:** 15 December 2026  

This document consolidates **all work required for Rasheeth's Customer Service module**, derived from the [Work Distribution](Docs/workload/Work%20Distribution.md), [Contribution Tracker](README.md), [Software Requirements](Docs/requirements/Software%20Requirements.md), [Original SRS](Docs/SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf), [Interim Report Amendments](Docs/requirements/Interim%20Report%20Amendments.md), [System Architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md), [API Conventions](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [Database Models](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [Recommendation Implementation Plan](Docs/design/Recommendation%20Implementation%20Plan.md), [Implementation & Local Setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md), [Support Acceptance & Traceability](Docs/requirements/Support%20Acceptance%20and%20Traceability.md), and the [Customer Android UI Design](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/04-android-customer/README.md).

---

## 1. Architecture & Technology Stack

Per the [System Architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) and [Implementation & Local Setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md):

| Layer | Technology / Location | Rasheeth's Scope |
| --- | --- | --- |
| **Mobile Client** | React Native (JSX) + Expo (`frontend/android`) | All Customer portal screens, sheets, toasts, and navigation (`390 × 844` baseline, Customer light/dark themes). |
| **Shared JS** | `frontend/shared/src` | Shared API client, connection hooks, and Experience theme tokens (`Customer light` / `Customer dark`). |
| **Backend API** | Java 21 + Spring Boot (`backend/src/main/java/lk/skillora/customer`) | Customer controllers, DTOs, services, repositories, validation, and integration with shared services. |
| **Database** | PostgreSQL 17 + Flyway (`backend/src/main/resources/db/migration`) | Customer-owned tables and foreign-key integrations with shared/provider/admin tables. |
| **Auth & Security** | JWT + Spring Security RBAC | Customer registration, email verification, login, password reset, and record-level ownership checks. |
| **Real-Time** | WebSockets (STOMP provisionally; Socket.IO in earlier drafts) | Live job-status updates, customer–professional chat, support ticket chat, and notifications. |
| **File Storage** | Protected file storage (`file_asset`) | Service request photos, warranty/rework/dispute evidence, and support ticket attachments. |

> **Scope Note (Interim Report Amendments):** Automatic AI classification, urgency inference, budget estimation, and material/equipment suggestions (`FR-07`–`FR-09`) are proposed for deferral. Customer service requests use plain-text descriptions, manual category selection, and manual emergency marking.

---

## 2. Requirements Traceability

### 2.1 Original SRS Functional Requirements (Customer Scope)
* **Authentication & Profile:** `FR-01` (register with name, email, contact, role), `FR-02` (email verification before activation), `FR-03` (login with email/password + JWT), `FR-04` (salted password hashing), `FR-05` (RBAC enforcement), `FR-06` (forgotten password reset & profile management).
* **Discovery, Requests, Quotations & Booking:** `FR-14` (display service categories & search professionals by category, location, rating, price), `FR-15` (create service request with description, photos, location, preferred date/time, expected budget), `FR-16` (mark request as emergency & prioritise), `FR-17` (compare itemized quotations), `FR-18` (accept quotation & book time slot), `FR-19` (prevent double booking of same professional & time slot), `FR-20` (reschedule or cancel bookings per cancellation rules), `FR-21` (recurring maintenance bookings & multi-professional project requests).
* **Tracking, Chat & Notifications:** `FR-27` (real-time booking/job status display: `Created → Quoted → Booked → In Progress → Completed`), `FR-29` (real-time chat between customer and professional), `FR-30` (in-app & email notifications for quotations, booking confirmations, cancellations, status changes, completion).
* **Reviews, Warranty, Rework & Disputes:** `FR-31` (submit ratings 1–5 & reviews for completed jobs), `FR-32` (submit warranty & rework requests with photo evidence), `FR-33` (raise disputes about a booking), `FR-34` (track warranty/rework/dispute status until resolution).
* **Loyalty Programme:** `FR-40` (earn loyalty points for eligible activities: completed services, repeat bookings, verified reviews, referrals), `FR-41` (view points balance & redeem for discounts/vouchers).

### 2.2 Amended Support & Recommendation Requirements
* **`REC-06` (Provider Recommendations):** Integrate Humaidh's `GET /api/v1/professionals/recommendations` into Customer Search (up to 10 active verified professionals matching category, area, and optional availability; rated sorted by `averageRating DESC, reviewCount DESC, id ASC`, then unrated; empty list when no matches).
* **`REC-12` (Recommendation Independence):** Core category browsing and ordinary professional search must remain fully functional if recommendations are disabled or return `503 RECOMMENDATIONS_UNAVAILABLE`.
* **Customer Support Entry Points:** `CS-01` (create & list own support tickets with attachments), `CS-03` (view ticket detail/history & reopen within eligible window), `CS-04` (real-time ticket chat & read markers), `CS-05` (search Help Centre & submit article helpfulness feedback), `CS-09` (submit 1–5 support rating & optional comment after resolution/closure), `CS-10` (support notifications), `CS-12` (appeal intake for suspended accounts).

### 2.3 Non-Functional Requirements
* **Performance:** Standard actions (login, viewing services, creating requests, booking) respond within 2–3 seconds under normal load.
* **Concurrency & Integrity:** Prevent double-booking of professional time slots; use `expectedVersion` and idempotency keys where applicable; transactional persistence of bookings, reviews, loyalty transactions, and support messages.
* **Security:** JWT authentication, RBAC (`CUSTOMER` role), ownership checks on all customer records and file downloads (return `404` for out-of-scope records, `403` for role/capability denial).
* **Accessibility & UX:** Keyboard-accessible forms, `48 dp` minimum touch targets, `> 15:1` primary text contrast across Customer light/dark modes, reduced-motion support.

---

## 3. Feature-by-Feature Implementation Breakdown

### Feature 1: Customer Registration, Sign-In & Profile (`FR-01`–`FR-06`)
* **Backend:**
  * Customer registration endpoint validating unique email, contact details, and password strength; hash password with bcrypt; assign `CUSTOMER` role in `AccountRole`; create `CustomerProfile`.
  * Email verification token generation, verification endpoint, and account activation gate (`FR-02`).
  * Login endpoint validating credentials and returning JWT (`FR-03`), plus password reset request & confirmation flow (`FR-06`).
  * Customer profile CRUD: personal details, preferred language, and **multiple saved addresses** (e.g., Home, Work) for quick location switching during discovery/requests.
* **Frontend (Android):**
  * `23-welcome`, `24-sign-in`, `31-create-an-account`, `19-you` (account hub).
  * Sheets: `49-personal-details`, `50-preferences` (theme/language), `41-home-address`, `51-reset-password`, `53-check-your-email`.
  * Toast: `64-check-your-inbox-for-the-reset-link`.

### Feature 2: Dashboard, Service Categories & Professional Search + `REC-06` (`FR-14`, `REC-06`, `REC-12`)
* **Backend:**
  * Read active `ServiceCategory` list (managed by Zaara).
  * Standard professional search/filter endpoint: filter verified active professionals by category, area/location, minimum rating, and price range, with pagination (`Page<T>`).
  * Integrate Humaidh's `GET /api/v1/professionals/recommendations` (`categoryId`, `areaId`, optional `startsAt`/`endsAt`) into customer search results.
  * Graceful fallback (`REC-12`): if recommendations return `503 RECOMMENDATIONS_UNAVAILABLE` or are toggled off, show ordinary search results and an explicit unavailable/empty state without blocking discovery.
* **Frontend (Android):**
  * `01-neighbourhood` (Customer Home dashboard: active location selector, search bar, popular service categories, "Get quotes" CTA, recent activity summary).
  * `02-explore` (category browsing & search entry).
  * `03-ac-repair` (category results + Top-10 recommended professionals).
  * `04-professional` (provider profile view: bio, ratings, verified credentials, portfolio, availability).
  * `67-no-matches` (genuine empty state).
  * Sheets: `33-search-filters`, `37-sahan-dias` (provider quick-view), `38-saved` (saved professionals), `39-verified-credentials`.

### Feature 3: Service Requests — Standard, Emergency, Recurring & Projects (`FR-15`, `FR-16`, `FR-21`)
* **Backend:**
  * `ServiceRequest` creation: category, title, description, location/address, preferred date/time, expected budget (`budget_min`/`budget_max`), hiring method, and protected photo uploads (`RequestAttachment`).
  * **Emergency Requests (`FR-16`):** Flag request as urgent/emergency and trigger `EmergencyDispatch` notifications to eligible nearby professionals.
  * **Recurring Maintenance (`FR-21`):** Create `RecurringServiceContract` (frequency, scope, price rules, renewal date) and generate `RecurringServiceInstance` records (`scheduled`, `completed`, `skipped`, `cancelled`).
  * **Multi-Professional Projects (`FR-21`):** Create `FreelanceProjectPost` for larger jobs requiring multiple professionals/partners, and receive/review project proposals.
* **Frontend (Android):**
  * `05-request-a-service`, `06-request-sent`, `15-plan-a-project`, `17-project-proposals`.
  * Sheets: `40-attach-a-file`, `42-repeat-service`, `43-request-urgent-help`, `46-choose-serendib`, `47-choose-metro-build`.
  * Toasts: `61-urgent-request-sent`, `62-project-partner-selected`.

### Feature 4: Quotation Comparison & Booking Management (`FR-17`–`FR-20`)
* **Backend:**
  * List and compare itemized `Proposal`s (labour cost, material/parts cost, duration, warranty terms, total amount, provider rating/verification) for a `ServiceRequest`.
  * **Accept & Book (`FR-18`, `FR-19`):** Transactional booking creation:
    * Verify selected `Proposal` is valid and unaccepted.
    * Check `AvailabilitySlot` for the professional (`FR-19` double-booking prevention using DB constraints / pessimistic or optimistic locking).
    * Create `Booking` + `WorkOrder` (`work_status`), mark slot as booked, update `ServiceRequest` status, and send confirmations (`FR-30`).
    * Handle slot race condition: return conflict error (`409`) if slot was just taken.
  * **Reschedule & Cancel (`FR-20`):** Validate against configurable cancellation/rescheduling policy rules (owned by Admin), update `Booking` and `AvailabilitySlot`, and notify the professional.
* **Frontend (Android):**
  * `07-compare-quotes` (side-by-side itemized quote comparison), `08-confirm-booking`, `09-visit-confirmed`, `10-my-bookings`.
  * Sheets: `32-choose-a-visit`, `34-manage-booking`, `35-move-your-visit`, `54-cancel-your-booking`, `55-time-just-taken`.
  * Toasts: `59-moved-to-thu-17-dec-at-13-00`, `66-booking-cancelled`.

### Feature 5: Job Tracking, Evidence, Service Chat & Notifications (`FR-27`, `FR-29`, `FR-30`)
* **Backend:**
  * Real-time job status timeline (`Created → Quoted → Booked → In Progress → Completed`) via REST + WebSocket subscription.
  * View `WorkEvidence` (before-and-after photos uploaded by the professional) and service receipt/payment summary (`PaymentTransaction`).
  * Customer–Professional service chat (`conversation` / `message` with service purpose, distinct from support chat), enforcing booking/request participant authorization.
  * In-app notification inbox & email delivery for quotations, booking confirmations, cancellations, status updates, and completion.
* **Frontend (Android):**
  * `11-visit-details` (live status timeline & visit info), `12-check-the-work` (review completed work & evidence), `20-inbox`, `21-nimal-perera` (service chat thread), `22-notifications`.
  * Sheets: `44-work-evidence`, `45-service-receipt`.
  * Toast: `56-message-sent`.

### Feature 6: Reviews & Ratings (`FR-31`)
* **Backend:**
  * Validate that `WorkOrder` belongs to the authenticated customer and is in `Completed` state.
  * Enforce one `Review` per `WorkOrder` (`work_order_id` unique).
  * Persist rating (`1–5`) and comment; emit event to update professional's aggregate rating/trust score and award loyalty points if eligible.
* **Frontend (Android):**
  * Sheet: `36-rate-your-service`.
  * Toast: `60-review-saved-40-points-earned`.

### Feature 7: Direct Warranty, Rework & Dispute Requests (`FR-32`–`FR-34`)
* **Backend:**
  * Submit direct `ReworkRequest` (linked to `Warranty` / `WorkOrder`) or `DisputeCase` (linked to `WorkOrder` / `Booking`) with description and photo evidence (`file_asset`).
  * Validate warranty eligibility window (`Warranty.start_date` to `expiry_date`) and booking ownership.
  * Route directly into **Zaara's Admin queue** and expose safe status updates (`open`, `under review`, `resolved`, etc.) back to the customer.
* **Frontend (Android):**
  * `13-warranty-request`, `14-report-an-issue`, `16-case-received`.

### Feature 8: Loyalty Wallet, Earning & Redemption (`FR-40`, `FR-41`)
* **Backend:**
  * Maintain `LoyaltyWallet` (`points_balance`, `tier`: `bronze`, `silver`, `gold`, `platinum`) per `CustomerProfile`.
  * Record immutable `LoyaltyTransaction` entries (`earn`, `redeem`, `adjust`, `reversal`, `expire`) with `points_delta`, `status` (`pending`, `posted`, `reversed`), `expiry_date`, and optional `work_order_id`.
  * Point earning triggers for eligible activities (completed services, repeat bookings, verified reviews, referrals) governed by Admin-configured `LoyaltyCampaign` / rules.
  * Redemption endpoint: list active `Reward`s, validate sufficient balance, create `RewardRedemption` (`requested`, `fulfilled`, `cancelled`), deduct points atomically, and apply discount/voucher to booking/checkout.
* **Frontend (Android):**
  * `18-rewards` (points balance, monthly earned summary, redeem options, recent activity).
  * Sheet: `48-redeem-1-000-points`.
  * Toast: `63-reward-saved-240-points-left`.

### Feature 9: Customer Support Portal Entry Points (`CS-01`, `CS-03`, `CS-04`, `CS-05`, `CS-09`)
* **Backend Integration:** Consumes Humaidh's Support & Help Centre APIs (`/support/tickets*`, `/help/*`, `/support/tickets/{id}/feedback`).
* **Frontend (Android):**
  * `25-help-centre` (search FAQs/articles by category), `28-help-centre` (article detail + helpful/unhelpful feedback).
  * `26-contact-support` (create support ticket with category, subject, description, attachments).
  * `27-sk-2408` (ticket detail, status history, real-time ticket chat, safe referral status projection).
  * `29-support-feedback` (1–5 rating + comment on resolved/closed ticket).
  * `30-appeal-a-suspension` (appeal form when suspension blocks sign-in).
  * Sheet: `52-reopen-ticket` (reopen within eligible window).
  * Toasts: `57-thank-you-for-your-feedback`, `58-appeal-received-ap-546`, `65-ticket-reopened`.

---

## 4. Database Entities & Data Model (Customer Scope)

Derived from [ERD-1](Docs/design/reference/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram/ERD-1%20Accounts%20and%20Verification.png), [ERD-2](Docs/design/reference/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram/ERD-2%20Service%20Request%20and%20AI%20Data.png), [ERD-3](Docs/design/reference/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram/ERD-3%20Proposals%20and%20Service%20Transactions.png), [ERD-5](Docs/design/reference/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram/ERD-5%20Platform%20Extension%20Database.png), and [Database Models](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md):

| Domain | Entities / Tables | Key Relationships & Notes |
| --- | --- | --- |
| **Identity** | `Account`, `AccountRole`, `CustomerProfile` | `CustomerProfile` links 1:1 to `Account` (`account_id`), stores `address` / saved addresses, `preferred_language`. |
| **Requests** | `ServiceRequest`, `RequestAttachment`, `EmergencyDispatch`, `FreelanceProjectPost` | `ServiceRequest` references `CustomerProfile` and `ServiceCategory`; tracks `urgency`, `status`, `hiring_method`, `budget_min/max`. |
| **Booking & Execution** | `Proposal`, `Booking`, `WorkOrder`, `WorkEvidence`, `PaymentTransaction`, `RecurringServiceContract`, `RecurringServiceInstance` | `Booking` links `CustomerProfile` and unique `selected_proposal_id`; `WorkOrder` links 1:1 to `Booking` (`work_status`, `started_at`, `completed_at`). |
| **After-Service** | `Review`, `Warranty`, `ReworkRequest`, `DisputeCase` | `Review` has unique FK to `WorkOrder`; `Warranty` links 1:1 to `WorkOrder` (`start_date`, `expiry_date`, `warranty_status`); `ReworkRequest` & `DisputeCase` flow to Admin. |
| **Loyalty** | `LoyaltyWallet`, `LoyaltyTransaction`, `Reward`, `RewardRedemption` | `LoyaltyWallet` links 1:1 to `CustomerProfile`; `LoyaltyTransaction` tracks `earn`/`redeem`/`adjust`/`reversal`/`expire` and optional `work_order_id`. |
| **Shared / Support** | `conversation`, `message`, `file_asset`, `notification`, `support_ticket`, `support_feedback` | Shared tables with purpose/scope isolation (`SERVICE` vs `SUPPORT`). |

---

## 5. API Surface (Customer Module)

All routes are prefixed with `/api/v1` using JSON, UUIDs, UTC ISO 8601 timestamps, `Page<T> {items, page, size, totalItems}`, and `ErrorResponse {code, message, fieldErrors, requestId}`.

### 5.1 Contracted Shared / Support / Recommendation Routes Used by Customer
*(Defined in [API Conventions and DTOs](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md))*
* `GET /professionals/recommendations` (`categoryId, areaId, startsAt?, endsAt?`) → `ProviderResults` (or `503 RECOMMENDATIONS_UNAVAILABLE` handled gracefully)
* `GET /support/ticket-categories`
* `POST /support/tickets`, `GET /support/tickets`, `GET /support/tickets/{id}`, `POST /support/tickets/{id}/transitions` (reopen)
* `GET /support/tickets/{id}/conversation`, `GET /support/tickets/{id}/messages`, `POST /support/tickets/{id}/messages`, `PUT /support/tickets/{id}/conversation/read`
* `GET /support/tickets/{id}/referrals` (safe status projection)
* `POST /support/tickets/{id}/feedback`
* `GET /help/articles`, `GET /help/articles/{id}`, `GET /help/article-categories`, `PUT /help/articles/{id}/feedback`

### 5.2 Customer Domain APIs (To Define in OpenAPI & Implement)
* **Auth & Profile:** `POST /auth/register`, `POST /auth/verify-email`, `POST /auth/login`, `POST /auth/password-reset/request`, `POST /auth/password-reset/confirm`, `GET/PUT /customers/me`, `GET/POST/PUT/DELETE /customers/me/addresses`
* **Discovery:** `GET /service-categories`, `GET /professionals` (search & filters), `GET /professionals/{id}` (public profile & credentials)
* **Service Requests & Projects:** `POST /service-requests`, `GET /service-requests`, `GET /service-requests/{id}`, `POST /projects`, `GET /projects/{id}/proposals`
* **Quotations & Bookings:** `GET /service-requests/{id}/quotations`, `POST /bookings` (accept quote + reserve slot), `GET /bookings`, `GET /bookings/{id}`, `POST /bookings/{id}/reschedule`, `POST /bookings/{id}/cancel`, `POST /recurring-contracts`
* **Execution & Chat:** `GET /work-orders/{id}`, `GET /work-orders/{id}/evidence`, service conversation/message endpoints
* **Reviews & After-Service:** `POST /work-orders/{id}/review`, `POST /work-orders/{id}/warranty-rework`, `GET /warranty-rework/{id}`, `POST /work-orders/{id}/disputes`
* **Loyalty:** `GET /customers/me/loyalty-wallet`, `GET /customers/me/loyalty-transactions`, `GET /loyalty/rewards`, `POST /loyalty/redeem`

---

## 6. Cross-Module Handoffs

| Collaborator | Direction | Interface / Responsibility |
| --- | --- | --- |
| **Sundhoos** (Professional) | Sundhoos → Rasheeth | Supplies `AvailabilitySlot`s, itemized `Proposal`s, `WorkOrder` status transitions, and `WorkEvidence` uploads. |
| **Humaidh** (Support & Recommendations) | Humaidh → Rasheeth | Supplies `REC-06` (`GET /professionals/recommendations`) and the Support/Help Centre backend APIs. |
| **Zaara** (Admin & Governance) | Rasheeth ↔ Zaara | Zaara manages `ServiceCategory` catalogue & loyalty rules; Rasheeth's direct warranty, rework, and dispute submissions enter Zaara's admin queue, and Zaara's case decisions/statuses project back to Customer views. |

---

## 7. Verification & Acceptance Checklist

Aligned with [Support Acceptance & Traceability](Docs/requirements/Support%20Acceptance%20and%20Traceability.md), [Implementation & Local Setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md), and [README.md](README.md):

1. **Integration & Concurrency Tests (Spring Boot + PostgreSQL):**
   * Double-booking prevention (`FR-19`): concurrent booking attempts on the same professional slot leave exactly one booking and return conflict (`409`) for the loser.
   * One review per completed `WorkOrder` (`FR-31`); reject reviews on incomplete or unowned jobs.
   * Atomic loyalty earn/redeem ledger updates (`FR-40`, `FR-41`); reject redemption exceeding `points_balance`.
   * Negative access tests: customer A cannot read/mutate customer B's requests, bookings, chats, warranty cases, loyalty wallet, or support tickets (`404`/`403`).
2. **Support & Recommendation Acceptance Scenarios:**
   * `AT-01` (Customer creates support ticket with attachment), `AT-06` (real-time chat & reconnect), `AT-07` (reopen within window), `AT-10` (Help Centre search & feedback), `AT-12` (single support rating), `AT-18` (direct warranty/rework routed to Admin), `AT-24` (core customer flows work when recommendations are unavailable), `AT-25` (`REC-06` top-10 sorting, ties, and empty state), `AT-26` (notification deduplication), `AT-27` (accessibility & performance).
3. **Contribution Tracker Completion ([README.md](README.md)):**
   * Update each of the 8 checklist items in `README.md` with commit, PR, and test references as each slice is delivered.
