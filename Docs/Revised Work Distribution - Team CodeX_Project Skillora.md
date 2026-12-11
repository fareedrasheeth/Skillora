# Skillora Revised Work Distribution

**Team CodeX · Proposed for team and supervisor review**

The [original Interim Report, Appendix A](Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf#page=77) defines the baseline ownership. Each owner delivers the relevant screens, APIs, data changes, validation, fixtures, tests, documentation and integration for their module.

| Member | Role and module | Responsibilities |
| --- | --- | --- |
| Rasheeth | Customer · Customer Service Management | Customer registration and profile, dashboard, provider search and category consumption, service requests, quotation comparison, booking and job-status logic, reviews, customer-side warranty requests, loyalty wallet and backend earning/redemption. Owns simplified professional recommendations (6) and customer support integration. |
| Sundhoos | Professional · Professional Management | Registration, professional dashboard, skills and portfolio, certificates and verification submissions, quotations, availability calendar, booking and scheduling, completed-job history, ratings and earnings. Integrates professional-side career recommendations and support. |
| Ashfak (Ahmath) | Company · Company and Workforce Management | Company registration, profile and verification submissions, vacancy publication with verified-company restrictions, opportunity feed, applications, employee and team management, worker assignment, workforce schedules, calendar and analytics. Integrates company candidate matching and support. |
| Humaidh | Customer Support Officer · Customer Support and Intelligent Recommendation Management | Support portal, ticket intake/queue, assignments, priorities, lifecycle, real-time communication, knowledge base, response-time tracking, referrals, response templates, feedback, notifications and support analytics. Owns vacancy matching (7), skill-gap analysis (10), training recommendations (11) and the resource catalogue implementation. |
| Zaara | Administrator · Admin, Trust and Service Governance | Admin dashboard, user account and role controls, professional/company/certificate verification, service categories, disputes, warranty, rework, fraud detection/alerts, trust scores, suspicious activity, loyalty rules where specified, governance, administrative data operations and platform analytics. Adds support permission provisioning, authorised oversight and handling of referred cases. |

## Integration ownership

| Interface | Ownership and handoff |
| --- | --- |
| Core availability and booking | Sundhoos supplies availability and professional schedule rules. Rasheeth owns customer booking. Ashfak supplies workforce assignments and calendar context. Agree the shared scheduling contract and exercise it across portals. |
| Governance case referral | Humaidh owns ticket referral and user-facing status. Zaara owns case intake, case links, administrative processing and the safe disposition summary. Rasheeth retains direct customer warranty submission. |
| Support portal integration | Humaidh supplies support actions, messages and safe notifications. Rasheeth, Sundhoos and Ashfak integrate entry points into their own portals. Shared authentication, communications and files use existing owners or a team-assigned infrastructure owner. |
| Recommendation inputs | Sundhoos supplies recorded profile skills and professional-side views. Ashfak supplies vacancy requirements and company candidate screens. Zaara supplies verification, role/permission oversight and agreed canonical skill access. Humaidh owns features 7/10/11 APIs and catalogue writes. |
| Catalogue permissions | Proposed capability allows Humaidh’s module to maintain training records. Zaara controls its grant and retains administrative oversight. Service categories and qualification decisions stay with Zaara. |

## Workload comparison

Assess each dimension independently. **Medium** means several related views or rules within one module. **High** means several distinct workflows, transactional rules, real-time behaviour or significant cross-module integration. The estimates compare breadth and implementation risk without assigning hours. Review actual effort after the first integrated sprint.

| Member | UI and APIs | Data and business rules | Permissions and integration | Testing and documentation |
| --- | --- | --- | --- | --- |
| Rasheeth | High · full customer journey | High · booking, job state and loyalty consistency | High · availability, quotations and warranty intake | High · booking conflicts, ledger consistency and end-to-end regression |
| Sundhoos | High · professional portal, calendar and quotations | High · scheduling, skills and verification submissions | High · customer booking, verification and career views | Medium · role, availability and history scenarios |
| Ashfak | High · recruitment and workforce screens | High · applications, teams, assignments and reporting | High · company scoping, verification and schedule handoff | Medium · cross-company and workforce scenarios |
| Humaidh | High · officer workspace, ticket views and content tools | High · ticket/message state, timing, feedback and structured recommendations | High · real-time access, case referral, catalogue and four portals | High · concurrent claims, message/referral access and recommendation fixtures |
| Zaara | High · admin portal and multiple case queues | High · decisions, trust/fraud, rework and analytics | High · elevated permissions and referral handoff | High · denial, audit and end-to-end case regressions |

**Delivery order.** For an independent demonstration, Humaidh starts with intake, authorised queue/assignment, messaging, audited ticket lifecycle, referral and a basic dashboard. Next, add knowledge content, deadlines, notifications, templates, feedback and operational analytics. Integrate recommendations once the necessary profile, vacancy and catalogue data is available. If the first sprint shows excess work, simplify visual reporting, reuse the same Help Centre editor and use one ticket-detail conversation rather than separate navigation. Treat advanced exports, multi-queue automation and richer charts as optional enhancements outside this proposal. Real-time access and administrative referral are Humaidh’s highest integration risks. Reusing shared identity, files and delivery infrastructure avoids assigning the entire platform foundation to the support module. Review scope and effort with all five owners.

## Proposed Appendix A wording for Humaidh

I am responsible for the Customer Support and Intelligent Recommendation Management module. I will develop the Customer Support Officer portal, ticket assignment and lifecycle, real-time conversations, knowledge base, response-time tracking, referrals, response templates, support notifications, satisfaction feedback and support analytics. I will deliver the related screens, REST operations, data changes and tests. Support issues that require administrative action will be referred to the Administrator, who will handle case decisions.

I will also develop vacancy-to-professional matching, skill-gap analysis and training recommendations using recorded skills and a curated resource catalogue. I will provide APIs and work with the professional and company owners to integrate their views. I will demonstrate the support workflow independently of the recommendations.
