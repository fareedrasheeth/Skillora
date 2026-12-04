# Skillora Database Models and Entities

**Team CodeX | Project Skillora**

**5 December 2026 | Proposed logical model**

PostgreSQL holds the shared application state. Names, fields and constraints below are proposed for the data-model review. Each group specifies its owning module and the records it supplies to other modules. The model uses UUID primary keys and stores timestamps in UTC with `timestamptz`.

## Core relationships

```mermaid
erDiagram
    ACCOUNT ||--o| PROFESSIONAL_PROFILE : owns
    ACCOUNT ||--o{ COMPANY_MEMBERSHIP : holds
    COMPANY ||--o{ COMPANY_MEMBERSHIP : grants
    COMPANY ||--o{ VACANCY : publishes
    VACANCY ||--o{ APPLICATION : receives
    PROFESSIONAL_PROFILE ||--o{ APPLICATION : submits
    APPLICATION ||--o| FREELANCE_CONTRACT : may_start
    SERVICE_REQUEST ||--o{ QUOTE : receives
    QUOTE ||--o| BOOKING : confirms
    BOOKING ||--|{ BOOKING_ASSIGNMENT : includes
    PROFESSIONAL_PROFILE ||--o{ BOOKING_ASSIGNMENT : serves
    FREELANCE_CONTRACT o|--o{ BOOKING_ASSIGNMENT : authorises
    BOOKING_ASSIGNMENT ||--o{ SCHEDULE_RESERVATION : reserves
    FREELANCE_CONTRACT ||--o{ PAYMENT_OBLIGATION : incurs
```

The diagram shows the main workflow links. Draft bookings may have an incomplete crew before confirmation. Exactly one lead and a non-empty crew are required at confirmation.

## Identity, profiles and catalogues

| Entity | Important fields and relationships |
| --- | --- |
| `account`, `account_role` | A person has one account, unique normalized email, password hash, lifecycle status and timestamps. Roles are separately assigned. Web sessions, mobile token renewal and account recovery records belong with Identity. |
| `customer_profile`, `saved_address` | Customer settings and addresses belong to an account. A confirmed request retains the address details it used so future profile changes preserve history. |
| `professional_profile` | Unique `account_id`, display details, experience, portfolio and verification state. `professional_skill`, `professional_service_category` and `professional_service_area` connect to controlled catalogue IDs. |
| `company`, `company_invitation`, `company_membership` | A company has verification status. Invitations hold an intended email, role and expiry. Acceptance creates an active membership keyed by company and account. The affiliation badge reads active memberships for the professional's account. |
| `verification_submission`, `verification_decision` | Subject is a professional or a company. Decisions record reviewer, decision, reason and time. Related documents are private. |
| `service_category`, `service_area`, `skill`, `skill_alias` | Canonical IDs and an active flag. Reviewed aliases map alternative labels to a single skill ID. Deactivation preserves historical references. |
| `training_resource`, `training_resource_skill` | Curated provider, title, URL, language, cost label, active state, review date and mapped skills. |

Profiles own public summaries. Administration owns verification decisions and catalogues. Workforce owns company invitations and memberships. Identity owns account and platform-role eligibility.

## Requests, quotes, bookings and work

| Entity | Important fields and relationships |
| --- | --- |
| `service_request` | Customer, selected category and area, description, address snapshot, preferred time, urgency flag and budget. Store the selected company or professional where applicable. |
| `quote`, `quote_line` | Request, issuing provider, items, currency, totals, duration, terms, revision and state. Preserve the accepted quote used by the booking. |
| `booking` | Accepted quote, customer, company if applicable, interval and lifecycle. Retain the source request through the accepted quote. Prevent multiple confirmed bookings for the same request. |
| `company_team`, `company_team_member` | Saved company teams reference members by membership ID. Snapshot the actual named professionals in the booking assignment records. |
| `booking_assignment` | Booking, professional, lead flag and source relationship. Company work uses an eligible employee membership or an accepted freelance contract. Uniqueness on booking and professional prevents repeated assignment. |
| `professional_availability_rule`, `availability_exception` | Professional working hours and dated blocks or overrides. Define recurrence and zone rules with the scheduling owner. |
| `schedule_reservation` | Professional, booking assignment, time interval and active/released state. Store every confirmed claim in the same table, including direct work and crew members. |
| `booking_event`, `completion_submission` | Actor, state transition and timestamp. Submissions retain evidence references and customer decisions. Corrections create additional history. |
| `recurring_service`, `project`, `project_milestone` | Recurrence definitions and project milestones link to the actual bookings. Each generated visit follows ordinary reservation rules. Final recurrence and milestone policies need review. |

### Preventing scheduling conflicts

At confirmation, resolve the crew and check eligibility, named lead and availability. Reserve every professional inside the same PostgreSQL transaction as the booking. A proposed database guard is an exclusion constraint on professional ID and overlapping `tstzrange` values for active reservations. With `[start, end)` intervals, adjacent bookings can share a boundary. For rescheduling, move all reservations in one transaction or keep the original booking unchanged if the new interval conflicts. Release the reservations when the applicable cancellation policy allows it.

## Recruitment, freelance contracts and payment records

| Entity | Important fields and relationships |
| --- | --- |
| `vacancy`, `vacancy_skill` | Company, opening type, description, publish status and requirements. Skills are marked required or preferred. Eligibility is evaluated from recorded profile and vacancy data. |
| `application`, `application_event` | Unique vacancy/professional pair, current state and reviewed transition history. An employment acceptance can lead to an employee invitation. |
| `freelance_contract` | Company, professional, originating application, scope, terms, agreed amount/currency, approval state and acceptance timestamps. For a single job, propose identifying the source request before the booking exists and binding it to the resulting booking. A multi-assignment contract can cover several named assignments under agreed terms or a stated date range. |
| `contract_assignment` | Join from accepted contract to eligible booking assignment when contractual work is recorded separately. Store the contract link only once, either here or directly on the assignment, after data-model review. |
| `payment_obligation` | Contract or other supported service reference, obligation kind, payer, recipient, amount, currency and status. Contractor payment records identify the paying company and receiving freelancer. Commission obligations identify the professional and the platform. Retain the commission calculation inputs agreed for that work. |
| `payment_declaration`, `payment_event` | Who reported payment, external reference if available, reported payment time, optional evidence and any confirmation or correction events. Scope amount and status updates to authorised actors. |

Contract eligibility applies to every appointment linked to the contract. Each confirmed appointment still creates its own scheduling claims. Track the two payment obligations separately so declaring a company payment cannot also mark the commission paid.

## Communications, after-service and administration

| Entity group | Integrity rules |
| --- | --- |
| `file_asset` and typed attachment records | Store uploader, purpose, media metadata and storage key. Authorise downloads by the attached business record. Certificates, verification files and work evidence have different visibility. |
| `conversation`, `conversation_participant`, `message`, `notification` | Only authorised participants read conversations. Notifications are user-scoped and workflow events have stable identifiers for retry handling. |
| `review` | Link to an eligible completed booking. Limit duplicates using the reviewed review policy and preserve the subject used for rating totals. |
| `service_case`, `service_case_event` | Warranty, rework and dispute cases link back to the original booking, evidence and case actors. Preserve each authorised decision. |
| `loyalty_rule`, `loyalty_entry` | Keep a ledger of earning and redemption events with a unique source reference for each eligible action. Apply balance and redemption updates transactionally. |
| `admin_audit_event` | Actor, operation, target, timestamp, reason where applicable and request ID. Avoid storing passwords, session tokens or private file contents. |

## Review and migration checklist

- Confirm the accepted-quote and crew constraints, referential actions, current/inactive membership handling and the historical snapshot rules.
- Agree how an ended contract or membership affects future assignments and how a completed booking's review identifies the recipient.
- Agree payment actors, commission triggers, local file backup and record retention before finalising nullable fields and constraints.
- Let each module provide versioned migrations for its own tables. Coordinate shared foreign keys, uniqueness constraints and fixture order before merging.
- Test against an actual PostgreSQL database with seeded records for parallel booking, failed crew reservations, cancellation/reschedule, cross-company access, duplicate submissions and external payment status.

See the [API draft](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) for proposed client representations and the [SRS](../Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) for the workflow requirements.
