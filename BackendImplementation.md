# Skillora — Backend Implementation Plan (Rasheeth · Customer Service)

**Owner:** M F A Rasheeth (`245084M`)  
**Branch:** `rasheeth`  
**Source:** Derived from [Fullimplementation.md](Fullimplementation.md), [API Conventions and DTOs](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [Database Models and Entities](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [System Architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md), and [Implementation & Local Setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md).  
**Last Updated:** 15 December 2026  

---

## 1. Backend Stack, Package Structure & Conventions

| Component | Technology / Path | Responsibility |
| --- | --- | --- |
| **Runtime & Framework** | Java 21 + Spring Boot (`backend`) | REST APIs, security, validation, transactions, WebSocket delivery. |
| **Customer Package** | `backend/src/main/java/lk/skillora/customer` | Controllers, DTOs, services, and repositories for Customer Service workflows. |
| **Database & Migrations** | PostgreSQL 17 + Flyway (`backend/src/main/resources/db/migration`) | Versioned SQL migrations, relational integrity, locks/constraints. |
| **Auth & Security** | Spring Security + JWT + bcrypt | Stateless JWT authentication, `CUSTOMER` RBAC, record-level ownership checks. |
| **Real-Time & Events** | WebSocket (STOMP provisionally) + transactional outbox/events | Live job status, service chat, support chat, and deduplicated notifications. |
| **File Storage** | Protected `file_asset` service | Validated upload/download of request photos and warranty/dispute evidence. |

### API & Error Conventions
* **Base Path:** `/api/v1` (JSON, UUID primary keys, UTC ISO 8601 timestamps).
* **Pagination:** `page` / `size` with stable ordering returning `Page<T> {items, page, size, totalItems}`.
* **Error Shape:** `ErrorResponse {code, message, fieldErrors, requestId}`:
  * `400` validation errors, `401` missing/invalid JWT, `403` role/capability denial, `404` absent or out-of-scope record (prevents existence leakage), `409` stale `expectedVersion` / duplicate / slot-taken conflict, `503 RECOMMENDATIONS_UNAVAILABLE` for optional recommendation outages.
* **Idempotency & Concurrency:** Idempotency keys scoped by actor + operation on retry-sensitive creates/messages; `expectedVersion` / DB locks on booking and state transitions.

---

## 2. Database Schema & Migrations (Customer Scope)

### 2.1 Customer-Owned & Core Transactional Tables
1. **`CustomerProfile`** (`customer_id` PK, `account_id` unique FK → `Account`, `address`, `preferred_language`) + saved customer addresses table (`customer_id` FK, label, address details, default flag).
2. **`ServiceRequest`** (`request_id` PK, `customer_id` FK, `category_id` FK → `ServiceCategory`, `title`, `description`, `location`, `urgency`, `status`, `hiring_method`, `budget_min`, `budget_max`, `created_at`).
3. **`RequestAttachment`** (`attachment_id` PK, `request_id` FK, `attachment_type`, `file_url` / `file_asset` FK).
4. **`EmergencyDispatch`** (`dispatch_id` PK, `request_id` FK, `provider_id` FK, `response_status`, `eta`).
5. **`FreelanceProjectPost`** (`project_post_id` PK, `category_id` FK, `created_by_account_id` FK, `title`, `location`, `budget`, `status`).
6. **`Booking`** (`booking_id` PK, `customer_id` FK, `selected_proposal_id` unique FK → `Proposal`, `scheduled_start`, `scheduled_end`, `booking_status`).
7. **`WorkOrder`** (`work_order_id` PK, `booking_id` unique FK, `work_status`, `started_at`, `completed_at`).
8. **`RecurringServiceContract`** & **`RecurringServiceInstance`** (`contract_id` PK, `customer_id` FK, `provider_id` FK, `frequency`, `scope`, `price_rules`, `renewal_date`, `status`; instances with `scheduled_date`, `status`, nullable `booking_id`).
9. **`Review`** (`review_id` PK, `work_order_id` unique FK, `reviewer_customer_id` FK, `provider_id` FK, `rating` 1–5, `comment`).
10. **`Warranty`**, **`ReworkRequest`**, **`DisputeCase`** (`warranty_id` linked 1:1 to `work_order_id` with `start_date`, `expiry_date`, `warranty_status`; `ReworkRequest` & `DisputeCase` linked to `WorkOrder`/`Warranty` and `assigned_admin_account_id`).
11. **`LoyaltyWallet`**, **`LoyaltyTransaction`**, **`Reward`**, **`RewardRedemption`** (`wallet_id` 1:1 with `customer_id`, `points_balance`, `tier`; immutable ledger `LoyaltyTransaction` with `transaction_type`, `points_delta`, `status`, `expiry_date`, `work_order_id`).

### 2.2 Key Constraints & Integrity Rules
* Prevent double booking (`FR-19`): enforce slot reservation atomicity on `AvailabilitySlot` / `Booking` (`SELECT ... FOR UPDATE` or unique/exclusion constraint on overlapping booked intervals per provider).
* Enforce one `Review` per `WorkOrder` (`UNIQUE (work_order_id)`).
* Enforce non-negative `LoyaltyWallet.points_balance` (`CHECK (points_balance >= 0)`) and atomic debit/credit within the same transaction as `LoyaltyTransaction` and `RewardRedemption`.
* Reuse shared `Account`, `AccountRole`, `ServiceCategory`, `Proposal`, `WorkEvidence`, `PaymentTransaction`, `conversation`, `message`, `file_asset`, `notification`, and `support_ticket` tables with purpose/scope isolation.

---

## 3. Feature-by-Feature Backend Implementation

### Module 1: Customer Registration, Auth & Profile (`FR-01`–`FR-06`)
* **Endpoints:**
  * `POST /api/v1/auth/register` — Validate email/password/contact, hash password with bcrypt, assign `CUSTOMER` role, create `CustomerProfile` & `LoyaltyWallet`, generate verification token, send verification email.
  * `POST /api/v1/auth/verify-email` — Activate account upon valid token (`FR-02`).
  * `POST /api/v1/auth/login` — Authenticate active account and issue JWT (`FR-03`); reject suspended accounts with safe suspension reference for appeal intake (`CS-12`).
  * `POST /api/v1/auth/password-reset/request` & `POST /api/v1/auth/password-reset/confirm` (`FR-06`).
  * `GET / PUT /api/v1/customers/me` — Read/update personal details and `preferred_language`.
  * `GET / POST / PUT / DELETE /api/v1/customers/me/addresses` — Manage multiple saved addresses.

### Module 2: Service Categories, Provider Search & `REC-06` Integration (`FR-14`, `REC-06`, `REC-12`)
* **Endpoints:**
  * `GET /api/v1/service-categories` — List active categories (managed by Zaara).
  * `GET /api/v1/professionals` — Paginated search & filter by `categoryId`, `areaId`/location, `minRating`, `maxPrice`, and verified active status.
  * `GET /api/v1/professionals/{id}` — Public verified professional profile, credentials summary, ratings, and availability.
  * **Recommendation Integration:** Customer search invokes Humaidh's `GET /api/v1/professionals/recommendations` (`categoryId, areaId, startsAt?, endsAt?`). If disabled or returning `503 RECOMMENDATIONS_UNAVAILABLE`, ordinary search continues unaffected (`REC-12`).

### Module 3: Service Requests — Standard, Emergency, Recurring & Projects (`FR-15`, `FR-16`, `FR-21`)
* **Endpoints:**
  * `POST /api/v1/service-requests` — Validate active category, customer ownership, optional `file_asset` attachments (`RequestAttachment`), save `ServiceRequest` (`status = CREATED`).
  * **Emergency Flow (`FR-16`):** When `urgency = EMERGENCY`, create `EmergencyDispatch` records for eligible nearby verified providers and push high-priority notifications.
  * `GET /api/v1/service-requests` & `GET /api/v1/service-requests/{id}` — Customer-scoped request listing and detail.
  * `POST /api/v1/recurring-contracts` & `GET /api/v1/recurring-contracts` — Create and manage `RecurringServiceContract` and scheduled `RecurringServiceInstance`s (`FR-21`).
  * `POST /api/v1/projects`, `GET /api/v1/projects/{id}`, `GET /api/v1/projects/{id}/proposals` — Multi-professional project posts (`FreelanceProjectPost`) and partner proposals (`FR-21`).

### Module 4: Quotation Comparison & Booking Engine (`FR-17`–`FR-20`)
* **Endpoints:**
  * `GET /api/v1/service-requests/{id}/quotations` — Return itemized `Proposal`s (labour, materials, duration, warranty, total, provider summary) for customer comparison (`FR-17`).
  * `POST /api/v1/bookings` — **Transactional Booking Creation (`FR-18`, `FR-19`):**
    1. Lock and verify `Proposal` belongs to the customer's `ServiceRequest` and is still open.
    2. Lock `AvailabilitySlot` for the provider; if already booked, abort with `409 SLOT_UNAVAILABLE`.
    3. Optionally validate and apply a `RewardRedemption` voucher/discount.
    4. Create `Booking`, create `WorkOrder`, mark slot booked, update `ServiceRequest` status, and emit confirmation notifications (`FR-30`).
  * `GET /api/v1/bookings` & `GET /api/v1/bookings/{id}` — Customer-scoped bookings.
  * `POST /api/v1/bookings/{id}/reschedule` & `POST /api/v1/bookings/{id}/cancel` (`FR-20`) — Enforce Admin-configured cancellation/reschedule window rules, release/swap `AvailabilitySlot` atomically, and notify the professional.

### Module 5: Job Status Tracking, Evidence, Service Chat & Notifications (`FR-27`, `FR-29`, `FR-30`)
* **Endpoints & Real-Time:**
  * `GET /api/v1/work-orders/{id}` — Current `work_status`, timestamps (`started_at`, `completed_at`), and status timeline (`Created → Quoted → Booked → In Progress → Completed`).
  * `GET /api/v1/work-orders/{id}/evidence` — Before-and-after `WorkEvidence` with customer-scoped file access.
  * `GET /api/v1/work-orders/{id}/receipt` — `PaymentTransaction` summary.
  * Service Chat (`conversation` / `message` with `SERVICE` purpose): REST history + WebSocket subscription gated by booking/request participant check.
  * Notifications: Reuse shared `notification` inbox (`GET /notifications`, mark read) with after-commit delivery for quotes, booking confirmations, cancellations, status updates, and completion.

### Module 6: Reviews & Ratings (`FR-31`)
* **Endpoint:**
  * `POST /api/v1/work-orders/{id}/review` — Verify customer owns `WorkOrder`, `work_status == COMPLETED`, and no review exists yet (`409` on duplicate). Persist `Review` (rating 1–5, comment), trigger provider rating/trust-score recalculation event, and trigger loyalty points award (`FR-40`).

### Module 7: Direct Warranty, Rework & Dispute Intake (`FR-32`–`FR-34`)
* **Endpoints:**
  * `POST /api/v1/work-orders/{id}/warranty-rework` — Verify customer ownership, active `Warranty` window (`start_date <= now <= expiry_date`), and valid evidence `file_asset` IDs; create `ReworkRequest` and route into Zaara's Admin queue.
  * `POST /api/v1/work-orders/{id}/disputes` — Create `DisputeCase` linked to `WorkOrder` with reason/evidence; route to Zaara's Admin queue.
  * `GET /api/v1/warranty-rework/{id}` & `GET /api/v1/disputes/{id}` — Safe customer-facing status projection reflecting Zaara's case disposition.

### Module 8: Loyalty Wallet, Earning & Redemption Engine (`FR-40`, `FR-41`)
* **Endpoints & Internal Service:**
  * `GET /api/v1/customers/me/loyalty-wallet` — Return `points_balance`, `tier`, and monthly earned total.
  * `GET /api/v1/customers/me/loyalty-transactions` — Paginated `LoyaltyTransaction` history.
  * `GET /api/v1/loyalty/rewards` — List active redeemable `Reward`s.
  * `POST /api/v1/loyalty/redeem` — Atomically lock `LoyaltyWallet`, verify `points_balance >= points_required`, insert `RewardRedemption` + negative `LoyaltyTransaction` (`redeem`), and return voucher/redemption record.
  * **Internal Earning Listener:** Transactional/event handler awarding points per Admin-configured rules (`LoyaltyCampaign`) on completed `WorkOrder`, repeat bookings, verified `Review`, and referrals.

### Module 9: Customer Support & Help Centre Integration (`CS-01`, `CS-03`, `CS-04`, `CS-05`, `CS-09`)
* Consumes Humaidh's shared Support & Help Centre services/endpoints with `CUSTOMER` JWT context:
  * Ticket intake, listing, detail, reopen transition (`POST /support/tickets/{id}/transitions`), real-time ticket chat (`conversation`/`message` with `SUPPORT` purpose), safe referral status projection, Help Centre search & feedback, and post-resolution support feedback (`1–5`).

---

## 4. Cross-Module Service Boundaries

* **With Sundhoos (Professional):** Read `AvailabilitySlot` (lock during booking) and `Proposal` (compare/accept); subscribe to `WorkOrder` status & `WorkEvidence` updates.
* **With Humaidh (Support & Recommendations):** Call `REC-06` recommendation service (`RecommendationService`) with `REC-12` circuit-breaker/fallback; share `conversation`, `message`, `file_asset`, `notification`, and `support_ticket` infrastructure.
* **With Zaara (Admin & Governance):** Read `ServiceCategory` and `LoyaltyCampaign`/cancellation rules; hand off `ReworkRequest` & `DisputeCase` into Admin workflow; emit `Review` / cancellation events for trust-score and fraud-alert evaluation.

---

## 5. Backend Testing & Verification Plan

Run `.\mvnw.cmd verify` from `backend/` plus PostgreSQL integration tests covering:
1. **Concurrency & Locking (PostgreSQL):**
   * Concurrent `POST /bookings` on the same `AvailabilitySlot` → 1 succeeds (`201`), 1 fails (`409 SLOT_UNAVAILABLE`).
   * Concurrent `POST /loyalty/redeem` exceeding balance → 1 succeeds, 1 fails without negative balance.
   * Duplicate `POST /work-orders/{id}/review` → `409`.
2. **Access Control & Isolation:**
   * Customer A reading/mutating Customer B's `ServiceRequest`, `Booking`, `WorkOrder`, `LoyaltyWallet`, `ReworkRequest`, or `support_ticket` → `404` (or `403` for admin/officer-only routes).
3. **Resilience & Acceptance Scenarios:**
   * `REC-06` returning `503 RECOMMENDATIONS_UNAVAILABLE` leaves `GET /professionals` and `POST /service-requests` fully operational (`AT-24`, `AT-25`).
   * Warranty/rework submission (`AT-18`), support ticket creation/chat/reopen/feedback (`AT-01`, `AT-06`, `AT-07`, `AT-12`), and notification deduplication (`AT-26`).
