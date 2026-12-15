# Skillora — Frontend Implementation Plan (Rasheeth · Customer Android)

**Owner:** M F A Rasheeth (`245084M`)  
**Branch:** `rasheeth`  
**Source:** Derived from [Fullimplementation.md](Fullimplementation.md), [Customer Android UI Design](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/04-android-customer/README.md), [Design Foundations](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/02-foundations/README.md), and [Implementation & Local Setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md).  
**Last Updated:** 15 December 2026  

---

## 1. Frontend Workspace & Architecture

| Workspace | Stack | Rasheeth's Mobile Scope |
| --- | --- | --- |
| `frontend/` (`src/`) | React Native (JSX) + Expo Router (Android Mobile App) | All Customer mobile screens (`src/app/customer/`, `src/features/customer/`), native mobile UI controls (`src/components/customer/`), native `<Tabs>` & `<Stack>` navigation, keyboard/safe-area layouts, real-time client, and state management. |
| `frontend/shared` | Platform-independent JS (`frontend/shared/src`) | Shared mobile API client, real-time WebSocket client, multipart upload helper, Experience theme tokens (`Customer light` / `Customer dark`), and unit tests. |

### Mobile Design & UX Standards
* **Viewport & Grid:** `390 × 844` Android mobile baseline, `20 dp` side margins, 4-column layout, hardware safe-area insets (`SafeAreaProvider` / `useSafeAreaInsets`).
* **Themes:** `Customer light` and `Customer dark` (violet & coral accent palette), switchable via Preferences and synced with Android `SystemUI` window background & `StatusBar`.
* **Spacing & Radii:** `4 px` base unit; `8–12 px` gaps between related controls; `24–32 px` section separation; `12 px` control radius; `16 px` surface radius; elevation reserved for selection and overlays.
* **Touch, Motion & Notices:** Native Android ripple + `100 ms` press feedback, `160 ms` stack/sheet transitions, immediate changes when OS reduced motion is enabled. Success toasts float above the bottom tab/gesture bar and auto-dismiss after `2.6 s`.
* **Mobile Ergonomics & Accessibility:** Minimum `48 dp` touch targets (with `hitSlop` padding on compact icons), `> 15:1` primary text contrast in both light and dark modes, `KeyboardAvoidingView` + pull-to-refresh on scrollable views, and Android hardware back dismissal on modals and bottom sheets.
* **Iconography:** Lucide native icons (`lucide-react-native`).

---

## 2. Core Frontend Infrastructure & Shared Components

### 2.1 Shared API, Auth & Real-Time Layer
1. **HTTP Client (`frontend/shared/src/apiClient.js`):**
   * Mobile Base URL resolution: `EXPO_PUBLIC_API_BASE_URL` override → auto-detected Expo Go host LAN IP on physical phones (`expo-device` + `expo-constants`) → `http://10.0.2.2:8080/api/v1` on Android Emulator (`localhost:8080` on iOS Simulator).
   * JWT Bearer token attachment, `401` session-expiry handling, and structured `ErrorResponse {code, message, fieldErrors, requestId}` parsing.
   * Idempotency key generation on retry-sensitive writes (ticket creation, messages, bookings).
   * Graceful handling of `503 RECOMMENDATIONS_UNAVAILABLE` (`REC-12`) without breaking discovery screens.
2. **Real-Time Client (`frontend/shared/src/realtimeClient.js`):**
   * WebSocket subscription manager for live booking/job status updates, customer–professional chat, support ticket chat, and in-app notifications.
   * Exponential-backoff auto-reconnect + `onReconnect` handler to reload persisted message history and unread counts.
3. **File Upload Helper (`frontend/shared/src/fileUpload.js`):**
   * React Native multipart `FormData` upload integration (`{ uri, name, type }`) for camera/gallery service request photos, warranty/rework/dispute evidence, and support ticket attachments.

### 2.2 Mobile Navigation Structure (`expo-router`)
* **Root Mobile Lifecycle (`src/app/_layout.tsx` & `src/app/index.tsx`):** `GestureHandlerRootView`, `SafeAreaProvider`, `SplashScreen` font gate, `SystemUI` background sync, native `slide_from_right` stack transitions, launching straight into the Customer mobile experience.
* **Auth Stack (`src/app/customer/auth/`):** Welcome → Sign In / Create Account / Check Email / Reset Password / Appeal a Suspension (when sign-in is blocked by suspension).
* **Main Customer Native Tab Navigator (`src/app/customer/(tabs)/` — 5 tabs kept mounted in memory):**
  1. **Home** (`01-neighbourhood`)
  2. **Explore** (`02-explore`)
  3. **Bookings** (`10-my-bookings`)
  4. **Inbox** (`20-inbox`)
  5. **You** (`19-you`)
* **Feature Stack Screens & Overlays (`src/app/customer/...`):** Pushed above `(tabs)` with `CustomerHeaderBar` and Android hardware back navigation for discovery results, provider profile, service request flow, quote comparison, booking confirmation, visit details, work review, warranty/dispute intake, project planning, loyalty rewards, notifications, Help Centre, and support ticket threads.

### 2.3 Reusable Customer Mobile UI Components (`src/components/customer`)
* `CustomerHeaderBar`, `CustomerInput` (mobile keyboard types, autofill, inline `fieldErrors`), `CustomerButton` (Android ripple, loading state), `CustomerSearchBar`, `FilterChip` & `SegmentedControl`, `StatusBadge`.
* `CustomerBottomSheet` (`32`–`55`, keyboard-avoiding + bottom gesture-bar safe area), `CustomerToast` (`56`–`66`, clears bottom tab bar, `2.6 s` auto-dismiss), `ConfirmDialog`, `SkeletonBlock` & `SkeletonCard`, `EmptyStateCard` (`67-no-matches`).
* Domain widgets: `ServiceCategoryTile`, `ProfessionalSummaryCard` (Verified badge & rating), `QuoteComparisonColumn`, `JobStatusTimeline`, `ChatBubble` & `AttachmentStrip`, `StarRatingSelector`, `LoyaltyPointsCard`.

---

## 3. Feature-by-Feature Frontend Implementation (67 Customer Assets)

All 31 screens, 24 bottom sheets, 11 toasts, and 1 empty state from [04-android-customer](Docs/design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/04-android-customer/README.md) are mapped below.

### Module 1: Registration, Sign-In & Profile (`FR-01`–`FR-06`)
* **Screens:**
  * `23-welcome` — Onboarding entry with Sign In / Create Account actions.
  * `24-sign-in` — Email & password login, forgot-password trigger, suspension appeal link.
  * `31-create-an-account` — Customer registration form with validation and email verification flow.
  * `19-you` — Customer account hub (profile summary, saved addresses, rewards link, support/Help Centre entry, preferences, sign out).
* **Bottom Sheets:**
  * `49-personal-details` — Edit name and contact details.
  * `50-preferences` — Theme (`Customer light` / `Customer dark`) and language selection.
  * `41-home-address` — Manage and switch between multiple saved addresses.
  * `51-reset-password` — Request password reset link.
  * `53-check-your-email` — Email verification / reset confirmation prompt.
* **Toast:**
  * `64-check-your-inbox-for-the-reset-link`

### Module 2: Dashboard, Categories, Search & `REC-06` Integration (`FR-14`, `REC-06`, `REC-12`)
* **Screens:**
  * `01-neighbourhood` — Customer Home dashboard: active neighbourhood/address selector, search bar, "One request. Multiple quotes." CTA, Popular Services grid, and Your Activity feed.
  * `02-explore` — Browse all active service categories and search professionals.
  * `03-ac-repair` — Category search results integrating Humaidh's Top-10 recommended professionals (`REC-06`) alongside ordinary search/filter results, with graceful fallback if recommendations are unavailable (`REC-12`).
  * `04-professional` — Professional detail view (bio, ratings, review count, verified badge, skills/portfolio, availability).
  * `67-no-matches` — Genuine empty state when no professionals match filters/recommendations.
* **Bottom Sheets:**
  * `33-search-filters` — Filter by category, area/location, rating, price range, and optional availability window.
  * `37-sahan-dias` — Quick-view provider summary sheet.
  * `38-saved` — Saved/bookmarked professionals list.
  * `39-verified-credentials` — Display provider's verified credentials summary.

### Module 3: Service Requests — Standard, Emergency, Recurring & Projects (`FR-15`, `FR-16`, `FR-21`)
* **Screens:**
  * `05-request-a-service` — Create service request (manual category, plain-text description, photos, saved/custom location, preferred date/time, expected budget).
  * `06-request-sent` — Request submission confirmation and next-steps summary.
  * `15-plan-a-project` — Create a multi-professional project request (`FreelanceProjectPost`).
  * `17-project-proposals` — View and compare partner/project proposals.
* **Bottom Sheets:**
  * `40-attach-a-file` — Camera/gallery/file picker for request photos and attachments.
  * `42-repeat-service` — Configure recurring maintenance schedule (`RecurringServiceContract`).
  * `43-request-urgent-help` — Mark request as emergency (`FR-16`) with urgency confirmation.
  * `46-choose-serendib`, `47-choose-metro-build` — Select project partner proposals.
* **Toasts:**
  * `61-urgent-request-sent`
  * `62-project-partner-selected`

### Module 4: Quotation Comparison & Booking Management (`FR-17`–`FR-20`)
* **Screens:**
  * `07-compare-quotes` — Side-by-side itemized quotation comparison (labour, parts/materials, total, warranty duration, available date, provider rating).
  * `08-confirm-booking` — Review selected quote, time slot, optional loyalty voucher/discount, and confirm booking.
  * `09-visit-confirmed` — Booking confirmation screen with summary and calendar details.
  * `10-my-bookings` — List of upcoming, active, completed, and cancelled bookings.
* **Bottom Sheets:**
  * `32-choose-a-visit` — Pick an available date/time slot from the provider's schedule.
  * `34-manage-booking` — Booking actions menu (reschedule, cancel, contact provider).
  * `35-move-your-visit` — Reschedule booking to a new available slot (`FR-20`).
  * `54-cancel-your-booking` — Cancellation confirmation showing applicable cancellation policy (`FR-20`).
  * `55-time-just-taken` — Conflict recovery sheet when a selected slot is booked concurrently (`FR-19` / `409`).
* **Toasts:**
  * `59-moved-to-thu-17-dec-at-13-00`
  * `66-booking-cancelled`

### Module 5: Job Tracking, Evidence, Service Chat & Notifications (`FR-27`, `FR-29`, `FR-30`)
* **Screens:**
  * `11-visit-details` — Live job-status timeline (`Created → Quoted → Booked → In Progress → Completed`) and visit details.
  * `12-check-the-work` — Completed job inspection screen with before/after evidence and action links (confirm/rate, warranty/rework, report issue).
  * `20-inbox` — Unified inbox listing active service conversations and support threads with unread indicators.
  * `21-nimal-perera` — Real-time customer–professional chat thread (`FR-29`) with attachment support.
  * `22-notifications` — In-app notifications list (`FR-30`, `CS-10`) with deep links to bookings, quotes, chat, and tickets.
* **Bottom Sheets:**
  * `44-work-evidence` — Full-screen/sheet viewer for before-and-after work photos.
  * `45-service-receipt` — Itemized service receipt and payment record summary.
* **Toast:**
  * `56-message-sent`

### Module 6: Reviews & Ratings (`FR-31`)
* **Bottom Sheet:**
  * `36-rate-your-service` — 1–5 star rating selector and written review input for eligible completed jobs (displays already-reviewed state if submitted).
* **Toast:**
  * `60-review-saved-40-points-earned`

### Module 7: Direct Warranty, Rework & Dispute Requests (`FR-32`–`FR-34`)
* **Screens:**
  * `13-warranty-request` — Direct warranty/rework submission form (select eligible job, describe issue, attach photo evidence).
  * `14-report-an-issue` — Raise a booking dispute (`FR-33`) with reason and evidence.
  * `16-case-received` — Confirmation and live status tracker reflecting Zaara's Admin case progression (`FR-34`).

### Module 8: Loyalty Wallet & Rewards (`FR-40`, `FR-41`)
* **Screens:**
  * `18-rewards` — Loyalty wallet displaying available points balance, monthly earned summary, redeemable rewards/vouchers, and recent point-earning/redemption transactions.
* **Bottom Sheet:**
  * `48-redeem-1-000-points` — Confirm points redemption for a discount/voucher (validates sufficient balance).
* **Toast:**
  * `63-reward-saved-240-points-left`

### Module 9: Customer Support Entry Points & Help Centre (`CS-01`, `CS-03`, `CS-04`, `CS-05`, `CS-09`)
* **Screens:**
  * `25-help-centre` — Search published Help Centre articles and FAQs by keyword and category.
  * `28-help-centre` — Article detail view with helpful / not-helpful feedback control.
  * `26-contact-support` — Create support ticket (category, subject, description, protected attachments).
  * `27-sk-2408` — Support ticket detail: status badge, history timeline, real-time ticket chat, attachment viewer, and safe referral status projection.
  * `29-support-feedback` — Submit 1–5 support rating and optional comment on resolved/closed tickets (`CS-09`).
  * `30-appeal-a-suspension` — Appeal intake form accessible when account suspension blocks sign-in.
* **Bottom Sheet:**
  * `52-reopen-ticket` — Reopen an eligible resolved/closed ticket with a required reason.
* **Toasts:**
  * `57-thank-you-for-your-feedback`
  * `58-appeal-received-ap-546`
  * `65-ticket-reopened`

---

## 4. State Handling & Error Recovery

| State / Scenario | Expected Frontend Behaviour |
| --- | --- |
| **Loading** | Display skeleton placeholders matching card/list layouts. |
| **Empty Search (`REC-06` / Filters)** | Render `67-no-matches` with clear filter-reset action. |
| **Recommendations Unavailable (`REC-12`)** | Show explicit unavailable notice on the recommendation section while keeping category browsing and standard search fully usable. |
| **Slot Conflict (`409`)** | Open `55-time-just-taken` sheet and refresh available slots from the backend. |
| **Stale Ticket Write (`409`)** | Prompt user and refresh ticket detail/version before retrying transition. |
| **Connection Lost / Reconnect** | Show offline/reconnecting indicator; on reconnect, fetch missed messages and unread counts. |
| **Validation Errors (`400`)** | Map `ErrorResponse.fieldErrors` inline to the corresponding form inputs. |

---

## 5. Frontend Verification Checklist

* Run `npm test` in `frontend/` for shared API/theme/logic unit tests.
* Run `npm run bundle:android` in `frontend/` to verify Expo bundle builds cleanly.
* Verify **Customer light** and **Customer dark** themes, `48 dp` touch targets, and contrast across all screens and sheets.
* Verify all 9 customer modules end-to-end against the Spring Boot API (including `REC-06` fallback when recommendations are disabled, double-booking conflict handling, loyalty redemption, warranty/dispute submission, and support ticket chat/reopen/feedback).
