# Skillora New Workload Distribution

> **Historical · 5 December draft.** The [Interim Report amendments](../../requirements/Interim%20Report%20Amendments.md) explain the source priority and link to the current review proposal.

**Team CodeX | Project Skillora**

**5 December 2026 | Proposed allocation for team approval**

This proposal preserves the requested workload balance: **Humaidh, Rasheeth and Ashfak have heavier assignments. Zaara and Sundhoos have lighter assignments.** It updates the [2 December allocation](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) for the full-project architecture and the added work on crews, freelance contracts and external payment tracking.

Each owner delivers the applicable web or Android screens, API behaviour, data changes, checks and documentation for their assigned workflows. Shared infrastructure has one owner. Feature owners integrate it into their own workflows and check the permissions at their boundary.

## Humaidh — platform, structured vacancy matching and payment records

| Area | Deliverable | Effort |
| --- | --- | --- |
| Identity and access | Common account lifecycle, activation and password reset, browser session, Android token flow, roles and account suspension enforcement. | High |
| Project foundations | Local runtime, shared configuration and OpenAPI setup. Coordinate consumable examples, seed data, backup/restore and the final Android build handoff. | High |
| Chat, notifications and protected files | Reusable services and access checks. Each feature owner supplies their own workflow events and access rules. | High |
| Vacancy/candidate matching (feature 7) | Deterministic eligibility, canonical skill matching, explanations and reviewed relevance fixtures. | Medium |
| External payment tracking | Payment-obligation records, declarations, status history, idempotency and summaries. Integrate with Ashfak's agreed contracts and the platform's commission policy once reviewed. | High |

**Handoff:** Publish authenticated account context, file and notification interfaces, matching responses and payment records. Verify both clients against one API, and show that the company payment and freelancer commission can move through their own states.

## Rasheeth — services, booking and customer-approved completion

| Area | Deliverable | Effort |
| --- | --- | --- |
| Service requests | Customer forms, manual selection, photos, location, preferred dates, budget and emergency flag. | Medium |
| Quotes | Professional and company quotation flows, itemised totals and customer comparison and acceptance. | Medium |
| Shared schedule and booking | Own availability rules and reservation logic across direct bookings, employees and contractors. Confirm the complete named crew atomically. | High |
| Changes and recurring work | Rescheduling, cancellation, recurring visits and reservation release under the agreed policy. | High |
| Job execution | Progress, professional or crew-lead evidence submission, correction and customer approval on both routes. | High |

**Handoff:** Supply authoritative availability checks, booking summaries and completion events to Sundhoos and Ashfak. Use Ashfak's crew membership and contract eligibility rules. Own tests for overlapping bookings and failed crew confirmation.

## Ashfak — company workforce, projects, contracts and after-service

| Area | Deliverable | Effort |
| --- | --- | --- |
| Employee membership | Company workforce directory, invitations, acceptance, revocation and role-scoped employee assignments in web and Android. | Medium |
| Teams and crews | Company teams, named crew selection, single lead and correct company scoping. Integrate scheduling through Rasheeth's booking service. | High |
| Freelance contracts | Convert accepted contract applications to agreed terms. Support a single job or multiple assignments, and hand the agreed amount and contract identity to payment tracking. | High |
| Projects and workforce reporting | Project requirements, milestones, assignment views and basic company-scoped operational metrics. | High |
| Warranty, rework, disputes and loyalty | After-service cases, corrective work, evidence, decisions, history and consistent reward records. | High |

**Handoff:** Supply active affiliation, assignment eligibility and agreed contract terms. Sundhoos owns the opening and application records. Humaidh owns payment-status persistence. Verify the crew and freelancer workflows across web, Android and shared scheduling.

## Zaara — administration, verification and career support

| Area | Deliverable | Effort |
| --- | --- | --- |
| Admin overview and user controls | Review queues, essential counters, account controls and restricted audit views. Connect to identity and case data supplied by their owners. | Low–Medium |
| Category, skills and resources | Manage service categories, canonical skill IDs, aliases and the training catalogue. | Low–Medium |
| Verification | Approve or reject professional and company submissions and record reasons. Review access to submitted documents using the shared file interface. | Medium |
| Skill gaps and training (features 10 and 11) | Compare recorded skills with a selected vacancy and return relevant curated resources. | Medium |

**Handoff:** Publish the catalogue and verification states required for discovery and recruiting. Verify that unverified companies cannot publish and that gap explanations and resource links reflect the catalogue.

## Sundhoos — profiles, discovery and recruitment

| Area | Deliverable | Effort |
| --- | --- | --- |
| Profiles and documents | Customer addresses, professional portfolios and service areas, company details, submissions and verification status. Display affiliation from Ashfak's active membership data. | Medium |
| Provider discovery (feature 6) | Browse categories and filter eligible profiles by area and optional availability, with stable ratings/review ordering. | Medium |
| Vacancies and applications | Manage employment and contract openings in the same workflow. Add applicant browsing, duplicate prevention and staff review. Send accepted contract applications to Ashfak. | Medium |
| Reviews and history | Eligible completed-job reviews, rating aggregation and basic history and earnings views. Consume booking and payment summaries. | Medium |

**Handoff:** Publish profile, vacancy and application data to the matching, workforce and training features. Verify the company badge, vacancy submission and approval, and the revised discovery order on the appropriate client.

## Integration responsibilities

| Connected workflow | Accountable owner | Required handoffs |
| --- | --- | --- |
| Same person signs into web and Android | Humaidh | Every owner connects identity and uses the relevant role and record-level permission rules. |
| Direct and company crew bookings compete for one schedule | Rasheeth | Ashfak supplies eligible named crew members and a lead. Sundhoos consumes authoritative availability in discovery. |
| Contract hiring becomes scheduled work | Ashfak | Sundhoos supplies accepted applications. Rasheeth provides schedule reservations. Humaidh consumes the agreed financial terms. |
| External payment and commission tracking | Humaidh | Ashfak supplies contract terms and Sundhoos consumes status summaries where needed. Payment verification permissions need policy approval. |
| Verified discovery and hiring | Sundhoos | Zaara supplies verification and catalogue data. Humaidh supplies structured vacancy matches. |
| Skill gaps and training | Zaara | Sundhoos supplies profile/vacancy records and Humaidh validates common matching fixtures. |

Review actual effort after the first integrated features. The heaviest risks are role-scoped access, concurrent scheduling, contract-to-assignment rules and payment history. Keep these with the proposed heavier owners unless the team confirms a redistribution. The [implementation guide](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) sequences the handoffs and defines the local acceptance checks.
