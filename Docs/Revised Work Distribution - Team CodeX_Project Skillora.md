# Skillora - Revised Work Distribution

**Team CodeX | Project Skillora**

**Date:** 2 December 2026

**Version:** 1.0

**Audience:** All five team members

**Project target:** 21 April 2027

## Purpose and allocation

Replace the previous module ownership with a fresh allocation for a beginner team. Humaidh, Rasheeth and Ashfak carry the heavier workflows; Zaara and Sundhoos own simpler, complete features. This is a responsibility plan, not a claim of completed implementation.

Every member owns the screens, APIs, database changes, validation, tests and documentation for assigned features. Standard frameworks and security libraries can be used; business workflows and integrations are implemented by the team.

| Member | Workload | Planning share | Responsibility |
| --- | --- | --- | --- |
| Humaidh | Heavier | 23% | Platform, access and vacancy matching |
| Rasheeth | Heavier | 23% | Service requests, quotations and bookings |
| Ashfak | Heavier | 24% | Business operations and after-service workflows |
| Zaara | Lighter | 15% | Administration, verification and career support |
| Sundhoos | Lighter | 15% | Profiles, discovery and recruitment |

Shares are approximate planning targets, not measured hours or marks. The heavier roles contain more scheduling, concurrency, state transitions and integration. Review actual effort at code reviews; keep each feature with one accountable owner.

The four retained AI/recommendation features are distributed across Humaidh, Sundhoos and Zaara. The removed AI features stay outside the implementation.

## Humaidh - Platform, access and vacancy matching

**Workload:** Heavier | **Planning share:** 23%

| Feature/function | Deliverable | Workload |
| --- | --- | --- |
| Account lifecycle | Registration, login, logout and shared account management. | High |
| Authentication and authorisation | Password hashing, sessions/tokens, role checks and record-level access. | High |
| Email verification and password reset | Expiring links, activation, reset validation and resend behaviour. | Medium |
| Real-time chat | Customer/professional conversations, message storage and reconnect behaviour. | High |
| Notification delivery | Shared in-app and email delivery for workflow events. | High |
| Vacancy matching - retained feature 7 | Match professionals and vacancies using the structured baseline and frozen-model experiment. | High |
| Matching reliability and evaluation | Explanations, reviewed relevance results, model availability and fallback behaviour. | High |
| Protected file-storage helper | Reusable upload, validation, access and retrieval support for other modules. | Medium |
| Runtime and delivery setup | Local startup, environment configuration, deployment setup and backup procedure. | High |

**Ownership boundary:** Build reusable platform services. Every feature owner connects those services to their own workflow and tests that integration. Module owners remain responsible for their own tables and migrations.

**Inputs and handoffs:** Receive profile and vacancy data from Sundhoos and canonical skills from Zaara. Receive notification events from the owners of bookings, workforce, verification and cases.

**Completion evidence:** A role-based login flow, a stored chat, workflow notifications and vacancy matching can be demonstrated locally. Matching has a documented baseline, evaluation and model-failure fallback.

## Rasheeth - Service requests, quotations and bookings

**Workload:** Heavier | **Planning share:** 23%

| Feature/function | Deliverable | Workload |
| --- | --- | --- |
| Manual service requests | Category, area, description, optional photos, preferred date/time and expected budget. | Medium |
| Emergency request flag | Customer-selected urgency flag, prioritisation and notification triggers. | Medium |
| Quotation management | Professional itemized offers, totals, duration, terms, editing and submission. | Medium |
| Quotation comparison | Customer comparison and selection of offers with different scope and terms. | Medium |
| Availability calendar | Working hours, blocked periods, existing commitments and calendar interaction. | High |
| Booking confirmation | Eligibility checks, slot reservation and prevention of simultaneous double booking. | High |
| Rescheduling and cancellation | Policy checks, released/reassigned slots, history and notification triggers. | High |
| Job progress and timeline | Allowed status transitions, timestamps and customer/professional views. | Medium |
| Evidence and completion approval | Before-and-after evidence, professional completion and customer acceptance/rejection. | High |
| Recurring service bookings | Repeated visits, future booking generation, conflicts and changes/cancellation. | High |

**Ownership boundary:** Own the authoritative availability and booking logic. Other modules query it rather than maintaining separate rules or calendars that can disagree. Recheck availability at booking confirmation.

**Inputs and handoffs:** Use Sundhoos's profiles, Zaara's service categories and Humaidh's account, file and notification services. Supply booking references and availability to discovery, projects and after-service workflows.

**Completion evidence:** A request can receive quotations, become a conflict-safe booking, be rescheduled and reach customer-approved completion. Calendar conflicts and recurring/cancelled bookings have explicit test cases.

## Ashfak - Business operations and after-service workflows

**Workload:** Heavier | **Planning share:** 24%

| Feature/function | Deliverable | Workload |
| --- | --- | --- |
| Employee directory | Company workforce records, employee details and active/inactive states. | Low-Medium |
| Teams and membership | Team creation, membership and company ownership checks. | Medium |
| Workforce assignment and scheduling | Assign employees/teams without overlapping existing commitments. | High |
| Multi-professional projects | Project requirements, worker/team coordination, milestones and progress. | High |
| Warranty and rework lifecycle | Original booking, warranty eligibility, evidence, responses, corrective work and closure. | High |
| Dispute-resolution lifecycle | Statements, evidence, escalation, decisions, case history and restricted actions. | High |
| Loyalty earning and redemption | Eligible credits, balances, redemption, history and duplicate-transaction prevention. | High |
| Workforce and project analytics | Company performance queries, date filters and clearly defined metrics. | Medium |

**Ownership boundary:** Own these workflows across all affected portals, including administrator case actions. Warranty/dispute state transitions belong here even when an administrator performs them. Use Rasheeth's booking interfaces for appointments and availability.

**Inputs and handoffs:** Use profiles and accepted applications from Sundhoos, booking/job data from Rasheeth, verification status from Zaara and shared access/notification services from Humaidh.

**Completion evidence:** A company can manage a team, assign work and track a project. A completed booking can produce a traceable warranty/dispute case, and loyalty transactions remain consistent under repeated requests.

## Zaara - Administration, verification and career support

**Workload:** Lighter | **Planning share:** 15%

| Feature/function | Deliverable | Workload |
| --- | --- | --- |
| Admin overview | Basic platform counters and review queues. | Low |
| Service-category administration | Create, edit and deactivate categories used by customer forms. | Low |
| Shared skills catalogue | Canonical skill identifiers and reviewed aliases for profiles, vacancies and matching. | Low-Medium |
| Training-resource catalogue | Stored titles, providers, URLs, skill tags, language and cost labels. | Low |
| Professional verification | Document review, approval/rejection reasons and verification status. | Medium |
| Company verification | Business-document review and approval/rejection status. | Medium |
| Account status controls | Admin activation/suspension screens connected to Humaidh's access-control mechanism. | Medium |
| Skill-gap insights - retained feature 10 | Compare recorded skills with selected vacancy requirements; distinguish required and preferred gaps. | Medium |
| Training recommendations - retained feature 11 | Retrieve relevant active resources for missing skills, prioritising free English material. | Medium |
| Audit history and basic reports | Restricted history views and basic platform reporting. | Medium |

**Ownership boundary:** Own verification decisions, reference catalogues and the two career/resource features. Ashfak owns dispute/rework logic. Humaidh supplies authentication and access control. A missing recorded skill is not proof that a person lacks the ability.

**Inputs and handoffs:** Use Sundhoos's profile, certificate and vacancy records. Publish category/skill identifiers, verification status and resource mappings for the other modules.

**Completion evidence:** An administrator can review submissions with recorded reasons. A professional can inspect exact recorded skill gaps and open real stored resource links. Empty skills/resources and unverified qualifications have explicit outcomes.

## Sundhoos - Profiles, discovery and recruitment

**Workload:** Lighter | **Planning share:** 15%

| Feature/function | Deliverable | Workload |
| --- | --- | --- |
| Landing and category browsing | Service listings, descriptions and navigation. | Low |
| Customer profile and addresses | Contact details and manually entered saved addresses. | Low |
| Professional profiles and portfolios | Skills, experience, qualifications, work samples and service areas. | Medium |
| Company profiles | Company description, contacts and business details. | Low-Medium |
| Document submission | Certificate/business-document uploads and verification-status display. | Medium |
| Professional recommendations - retained feature 6 | Category/area filters, optional availability, then rating/review-count ordering; up to ten results. | Medium |
| Vacancy management | Create, edit, publish and close opportunities, enforcing verified-company restrictions. | Medium |
| Vacancy browsing and applications | Browse, apply and prevent duplicate applications. | Medium |
| Application review | Company shortlisting, acceptance/rejection and status views for both parties. | Medium |
| History, reviews and professional summaries | Completed-job display, eligible reviews, rating aggregation and basic earnings/job summaries. | Medium |

**Ownership boundary:** Own profiles, discovery and recruitment records. Use Rasheeth's availability checks, Humaidh's vacancy/candidate matching results and Zaara's verification/skill data. Ashfak owns employee records after a company adds an accepted applicant to its workforce.

**Inputs and handoffs:** Receive shared account/file services from Humaidh, completed-job/availability data from Rasheeth and categories, skills and verification decisions from Zaara. Supply profiles, vacancies and application states to the consuming modules.

**Completion evidence:** A professional can publish a profile and submit documents; a verified company can publish a vacancy and review applications. Customer discovery follows the agreed filter/sort rules and reviews are restricted to eligible completed services.

## Shared interfaces and integration

| Shared area | Owner | Responsibilities of the other members |
| --- | --- | --- |
| Accounts and permissions | Humaidh | Every member applies shared access rules to their own APIs and screens. |
| Categories, skills and training IDs | Zaara | All forms, matching inputs and resource mappings use the same identifiers. |
| Availability and bookings | Rasheeth | Discovery, workforce, projects and corrective appointments query the authoritative booking interfaces. |
| Verification status | Zaara | Discovery and vacancy publishing enforce current approval and account status. |
| Profiles, vacancies and applications | Sundhoos | Matching, career support and workforce use agreed data and accepted-application states. |
| Workforce, cases and loyalty | Ashfak | Connected records retain correct company, booking and user references. |
| Notifications and file handling | Humaidh | Feature owners trigger the correct events and apply file ownership/access checks. |
| Schema changes and migrations | Each feature owner | Coordinate shared relationships before implementation; maintain migrations for owned records. |
| Feature testing and integration | Each feature owner | Test complete journeys with the owners of every connected feature. |

Agree data examples and failure responses before integration. Receiving data does not transfer responsibility for the consuming feature. No member is the default owner of fixing all other modules.

## Delivery sequence

**1. Shared foundations:** Agree identifiers, data contracts, status values and sample records. Establish accounts and basic service startup.

**2. Independent feature slices:** Each owner builds UI, APIs, data and checks against shared fixtures while dependent modules are in progress.

**3. Connected journeys:** Connect discovery to booking, recruitment to matching/workforce, and completed work to reviews/cases/loyalty.

**4. Review and handover:** Run regression and failure checks, review workload balance, prepare local instructions and rehearse the team demonstration.

## Scope boundaries

### Retained AI and recommendation features

| Feature number | Owner | Scope |
| --- | --- | --- |
| 6 | Sundhoos | Professional recommendations: category/area filtering, optional availability and rating/review-count sorting. |
| 7 | Humaidh | Vacancy/candidate matching, explanations, relevance evaluation and structured fallback. |
| 10 | Zaara | Recorded skill-gap comparison for a selected vacancy. |
| 11 | Zaara | Training/resource retrieval for the identified missing skills. |

Professional recommendations use active, verified providers matching the manually selected category and area. Apply availability only when requested. Sort rated providers by average rating descending, then review count descending; place unrated providers afterwards and use ID as a stable final tie-breaker. Return up to ten genuine results.

### Removed AI features

Automatic request classification; chatbot/guided assistant; urgency assessment; material/equipment suggestions; budget estimation; freelance bid/tender analysis; trust/risk signals; voice transcription; and photo interpretation. Ordinary forms, photos as evidence and human administrative decisions remain available.

### Unconfirmed extensions outside this baseline

Supplier marketplace, equipment rentals, online payments, B2B tenders, separate freelance bidding, offline synchronisation, multilingual interfaces, workforce attendance/leave, training enrolment/completion tracking, digital CV/report exports and automatic emergency dispatch require separate scope decisions. They are not added to this allocation by implication.

## Team completion checklist

- Each assigned feature has a clear owner and a working screen/API/data flow.
- Permissions and record ownership are checked, including invalid and empty inputs.
- Booking, scheduling and loyalty changes remain correct under repeated or conflicting requests.
- Matching has a documented baseline, evaluation and fallback. Skill gaps/resources come from recorded catalogue data.
- Cross-module journeys are tested together and local run/demo instructions are repeatable.

## Document status and references

This document records the revised allocation discussed on 2 December 2026 and replaces the earlier module ownership in the original work-distribution slides. It does not expand the agreed four-feature AI scope or change the project target.

- AI Module Implementation Plan - Team CodeX_Project Skillora.md: retained feature scope and implementation boundaries.
- SRS document - Team CodeX_Project Skillora.pdf: original functional requirements; removed AI requirements are historical.
- Work Distribution - Team CodeX_Project Skillora.pptx: original ownership, superseded by this document.
