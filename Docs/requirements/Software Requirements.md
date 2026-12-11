# Skillora Software Requirements Specification

**Team CodeX · IS2901 · Proposed amendment for team and supervisor review**

The [Interim Report](../Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf) governs the approved baseline. This document adds support requirements and specifies the proposed recommendation changes. Read it with the [original SRS](../SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf). Existing requirement IDs and business requirements carry forward subject to the explicit changes in the [amendment log](Interim%20Report%20Amendments.md). The CS, REC and NFR-CS identifiers below use separate namespaces from the original and December-draft FR identifiers.

## Roles and baseline workflows

| Role | Original workflow and proposed integration |
| --- | --- |
| Customer | Registration and profile, customer dashboard, professional and category search, service requests, quotation comparison, booking, job tracking, reviews, warranty request and loyalty wallet. Adds support intake, conversation and feedback. |
| Professional | Registration, profile, skills, portfolio, certificates and verification submission, quotations, availability, booking management, completed jobs, ratings and earnings. Adds support and uses the optional career views. |
| Company | Registration and profile, verification submission, vacancies, opportunity feed, applications, employees, teams, assignments, workforce schedule, calendar and analytics. Only verified companies can publish opportunities. Adds support and an optional candidate match view. |
| Customer Support Officer | Permission-scoped portal for general support operations and administrative referrals. |
| Administrator | Admin dashboard and account, role, permission, professional/company/certificate verification, category, dispute, warranty, rework, fraud, trust score, suspicious activity, loyalty-rule, governance, administrative data and platform analytics controls. Adds authorised referral intake and support oversight. |

Only authorised Administrators can provision the Customer Support Officer role and its capabilities. Public registration serves the original eligible user categories.

Company employee and freelance participation can use existing relationships under the baseline. The [amendment log](Interim%20Report%20Amendments.md) records the scope status of earlier marketplace and architecture proposals.

## Support functional requirements

| ID | Requirement |
| --- | --- |
| CS-01 | An authenticated Customer, Professional or authorised Company representative can create a general support ticket. Capture subject, description, category and optional protected attachments. The server assigns ID, creator, timestamps, default priority and OPEN state. The creator can list and view their own tickets, messages and permitted referral summaries. |
| CS-02 | Officers can view assigned tickets and eligible queue items according to support permissions, filter and search permitted results, assign or claim unassigned tickets and change category or priority. Queue assignment permission is required to assign another officer or reassign. Priorities are LOW, MEDIUM, HIGH and URGENT within support. |
| CS-03 | Enforce the ticket lifecycle and record actor, previous and new status, reason where required, timestamp and resolution details. Reject stale writes. Ticket detail includes assignment, messages, attachments, operational deadlines and the history the viewer may see. |
| CS-04 | Users and assigned officers can exchange durable, real-time messages in a ticket-linked conversation with protected attachments, timestamps and read/unread indicators. Enforce ticket and participant permissions on history, sends, attachment downloads and each subscription. |
| CS-05 | Officers can draft, edit, categorise, publish and archive help articles, FAQs and guides. Users can search published content and submit article feedback. Help content covers tasks such as signing in, profiles, uploads, booking, quotations, applications, vacancies and loyalty wallet use. The Administrator governs official policies. |
| CS-06 | Track first response, queue waiting, resolution, response deadlines, resolution targets and overdue or upcoming cases using the timing rules below. |
| CS-07 | An assigned officer with referral permission supplies case type, reason and selected support evidence. Link an existing case with administrative validation or submit an intake request for the Administrator to link or open a case. Referral types include dispute, fraud, warranty, rework, verification, suspension appeal, suspicious activity and policy violation. Officers and users see only their authorised referral summary. The Administrator owns case decisions. |
| CS-08 | Officers with content permission can create, edit, search, categorise and activate/deactivate response templates. An active template can prefill an editable reply. Sending follows the ordinary message flow. |
| CS-09 | A ticket creator can submit one rating from 1–5 and an optional comment after resolution or closure. Maintain ticket/date linkage and report aggregate support satisfaction independently of service reviews. |
| CS-10 | Reuse notification delivery for ticket creation, assignment, replies, state changes, requests for information, referral, resolution, closure, feedback requests and overdue events. Deduplicate per recipient and transition/deadline event. |
| CS-11 | Support dashboard shows totals, open, assigned, in progress, waiting for user, referred, resolved, closed, reopened and overdue tickets, recent activity, response and resolution averages and satisfaction. Support analytics show volume, category, priority, resolution rate, overdue counts, recurring technical issues, referrals and rating trends. All data respects the viewer’s support scope. |
| CS-12 | Officers guide users on registration, login/recovery, profiles, uploads, notifications, booking, quotations, applications, vacancies and loyalty. Their permissions cover general support and referral only. Use established recovery, booking, ledger, verification and administrative workflows for user or record changes. |

### Ticket lifecycle

| Current state | Allowed next state | Actor and condition |
| --- | --- | --- |
| OPEN | ASSIGNED | Eligible officer claims, or permitted queue manager assigns. |
| ASSIGNED | IN_PROGRESS | Assigned officer starts work. |
| IN_PROGRESS | WAITING_FOR_USER, REFERRED_TO_ADMIN, RESOLVED | Assigned officer sends an information request, creates a referral, or records a resolution summary respectively. |
| WAITING_FOR_USER | IN_PROGRESS | Ticket creator replies, or assigned officer resumes with a reason. |
| REFERRED_TO_ADMIN | IN_PROGRESS | Assigned officer resumes after an administrative disposition or return is recorded. Case disposition does not resolve the support ticket. |
| RESOLVED | CLOSED, REOPENED | Assigned officer closes, or assigned officer or creator reopens with a reason within the agreed window. |
| CLOSED | REOPENED | Assigned officer or creator reopens with a reason within the agreed window. |
| REOPENED | IN_PROGRESS, ASSIGNED | Current officer resumes or an eligible officer is assigned if no assignment remains. |

Reassignment of an active ticket uses a separate audited action and retains its state. An unassigned REOPENED ticket enters ASSIGNED when claimed. A creator’s reply and an officer’s request for information update the state in the same transaction as the message. CLAIM, transition and referral writes use an expected ticket version. Capture operational transitions independently of administrative dispositions. The team must approve the reopening window and grounds for reopening.

### Timing and reporting

Use UTC timestamps. Proposed clocks use elapsed calendar time. First-response time runs from creation to the first officer message sent to the creator. Automatic acknowledgements and internal actions do not satisfy it. Queue waiting runs from creation until first assignment. The resolution clock runs from creation to first resolution, subtracting WAITING_FOR_USER and REFERRED_TO_ADMIN intervals. Accumulate paused intervals from status history and record referral turnaround separately. Reopened work starts a new resolution cycle at reopening while retaining the first-cycle metrics. Compare only running clocks against their priority targets. Upcoming thresholds, priority-change target rules and the hours per priority require approval. Report averages for completed measurements, include denominators and report resolution rate by creation cohort, using tickets reaching RESOLVED or CLOSED by the report end divided by tickets created in the cohort.

### Permission boundary

| Area | Customer Support Officer | Administrator |
| --- | --- | --- |
| Tickets, conversations, Help Centre, templates, feedback and support analytics | Manage within assigned permissions and queue scope | Authorised oversight, including policy oversight and audited ticket access |
| Administrative referral | Submit with minimum necessary context and view permitted status | Receive, link, investigate, approve, reject, resolve and audit through the applicable administrative workflow |
| Disputes, warranty, rework, fraud, suspicious activity, trust scores, account suspension, roles, service categories, loyalty rules and platform policy | Provide general guidance and submit a referral where applicable | Full responsibility for decisions and processing |
| Professional, company and certificate verification | Explain the submission process and refer issues | Full access and authority under verification permissions |
| Analytics | Own scoped support analytics and supply agreed aggregates for the admin overview | Own platform analytics and display the agreed support aggregates in the admin overview |

Backend checks distinguish queue visibility, assigned ticket access, case oversight and catalogue permissions. Ticket attachments share the ticket’s access scope. Passwords, tokens, private verification records, case decision notes and unrelated accounts are outside support access.

A user whose suspension blocks sign-in can use a dedicated appeal form. Verify account ownership before sharing account details. Customer Support handles intake and updates. Administration owns the suspension and appeal decision. See the [support and admin handoffs](../workload/Work%20Distribution.md#support-and-admin-handoffs).

## Recommendation requirements

| ID | Feature | Requirement |
| --- | --- | --- |
| REC-06 | Simplified professional recommendations | Return up to ten active verified professionals matching user-selected service category and area and optional confirmed availability. Sort rated results by average rating, then review count descending and ID ascending. Place unrated results after rated results. Return an empty list for no matches. |
| REC-07 | Vacancy-to-professional matching | Show suitable vacancies to professionals and eligible candidates to authorised companies. Enforce mandatory eligibility, published/open vacancy and active verified company rules. Return explanations, matched/missing required and preferred skills and insufficient-data indicators. The company makes hiring decisions. |
| REC-10 | Skill-gap analysis | Compare canonical recorded professional skills against a selected accessible vacancy. Distinguish required from preferred and missing records from insufficient information. |
| REC-11 | Training recommendations | Use active reviewed catalogue entries for recorded gaps. Prioritise free English resources and required-skill gaps. Return resource title, provider, URL, mapped skills, language, cost and review date. |
| REC-12 | Independence | Core workflows run with recommendations disabled or unavailable. Offer explicit empty, incomplete-data and unavailable states in recommendation screens. |

## Non-functional requirements

| ID | Requirement |
| --- | --- |
| NFR-CS-01 | Use JWT, backend RBAC and record-level checks for REST, real-time operations and file downloads. Audit role changes, support assignments and status changes, referral links, content publishing and authorised oversight. |
| NFR-CS-02 | Keep ticket writes, messages and history consistent under retries and simultaneous updates. Test negative access cases and notification deduplication. |
| NFR-CS-03 | Use keyboard-accessible forms, visible status labels and readable dashboards. Evaluate the original ordinary-action response target on documented test fixtures. |

See the [API](../architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [logical model](../architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [recommendation plan](../design/Recommendation%20Implementation%20Plan.md) and [acceptance scenarios](Support%20Acceptance%20and%20Traceability.md).
