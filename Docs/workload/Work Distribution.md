# Skillora Work Distribution

**Team CodeX · Agreed workload allocation · 11 December 2026**

Section 6, pages 8–9, of the [project proposal](../Project%20proposal%20report%20-%20Team%20CodeX_Project%20Skillora.pdf#page=8) is the baseline for individual ownership. Humaidh delivers the retained recommendations from his original module and the new Customer Support Officer role. The support and governance handoffs below apply to the original module assignments.

## Module owners

| Member | Module | Responsibilities |
| --- | --- | --- |
| Rasheeth | Customer Service | Customer registration and login, dashboard, profile, professional search, service categories, service requests, quotation comparison, booking, job status, reviews, direct warranty requests, and the loyalty wallet and earning/redemption logic. Integrates the provider recommendation results into customer search. |
| Sundhoos | Professional Management | Professional registration, dashboard, profile, skills, portfolio, certificate and verification submissions, category browsing, quotations, availability calendar, scheduling and booking management, completed-job history, ratings and earnings. Integrates career recommendations in the professional portal. |
| Ashfak (Ahmath) | Company and Workforce Management | Company registration, profile and verification submissions, vacancy publication restricted to verified companies, opportunity feed, applications, employees, teams, worker assignments, company calendar, workforce scheduling and analytics. Integrates candidate recommendations in the company portal. |
| Humaidh | Customer Support and Intelligent Recommendation Management | Officer portal, support ticket intake, queues, assignment, triage, lifecycle, messaging, Help Centre, templates, response tracking, referrals, notifications, feedback and support analytics. Owns simplified professional recommendations (6), vacancy-to-professional matching (7), skill-gap analysis (10), training recommendations (11) and the training resource catalogue implementation. |
| Zaara | Admin, Trust and Service Governance | Admin portal, accounts and role controls, professional/company/certificate verification, service categories, disputes, warranty and rework, trust scores, fraud alerts and suspicious-activity investigations, administrative data operations and platform analytics. Provisions support permissions, audits authorised oversight and processes referred administrative cases. |

Each owner delivers the screens, APIs, data changes, validation, tests and documentation for their module. Rasheeth, Sundhoos and Ashfak integrate support entry points in their respective portals. The recommendation handoffs are documented in the [recommendation implementation plan](../design/Recommendation%20Implementation%20Plan.md).

## Support and admin handoffs

| Area | Humaidh · Customer Support | Zaara · Administration |
| --- | --- | --- |
| Disputes | Own the support ticket, collect the initial details, refer the dispute and share the approved outcome with the user. | Own the dispute case, investigate, review evidence, decide the outcome and record the summary support can share. |
| Warranty and rework | Record the booking reference and relevant evidence, link the ticket to any existing case, and keep the user updated. | Own the case, check eligibility, review evidence, approve or reject rework, and close the case after recording the outcome. Rasheeth's direct customer warranty requests enter the same admin workflow. |
| Verification | Guide users to the professional or company submission flow, explain the status they can see, and refer stalled or disputed submissions using the verification reference and issue summary. | Review the original documents in the verification workflow, request corrections, approve or reject submissions and record the reason. Sundhoos owns professional and certificate submissions. Ashfak owns company submissions. |
| Fraud and suspicious activity | Receive user reports, collect relevant references or evidence, link an existing case where applicable, and share the update Zaara clears for the user. | Own investigations, platform-generated alerts, evidence review, trust-score rules and enforcement decisions. Platform-generated alerts enter the admin workflow directly. |
| Account suspensions and appeals | Own appeal intake and communication. Link the suspension reference, capture the user's grounds, refer the appeal and relay the authorised decision. Offer an appeal-only form when suspension blocks sign-in and verify account ownership before sharing account details. | Own the suspension and appeal decision. Review the original action and new evidence, then record whether to uphold, change or lift the suspension. |
| Support permissions and admin oversight | Enforce ticket access in the support module. Users see their own tickets. Eligible officers see limited queue summaries and can claim unassigned tickets. Assigned officers can open, reply to and update the ticket. Require the queue-management permission for assigning another officer or reassigning. Enforce current access for messages and attachments. | Grant and revoke officer, queue-management and oversight permissions. Authorised admins can open a ticket for a referral or audit. Humaidh implements the support access check and audit record for the admin's reason and access. |
| Analytics | Own ticket volumes, backlog, response and resolution times, overdue tickets, referrals and support satisfaction. Provide agreed support aggregates for the admin overview. | Own platform analytics, including registrations, verifications, bookings, disputes, warranty and rework, fraud alerts and account actions. Display the agreed support aggregates in the admin overview. |

The support ticket and administrative case have separate lifecycles. Humaidh tracks the support handoff and user communication. Zaara records the case decision and the outcome that support can share.

## Appendix A wording for Humaidh

I am responsible for the Customer Support and Intelligent Recommendation Management module. I will develop the Customer Support Officer portal, ticket intake and assignment, the ticket lifecycle, real-time conversations, the Help Centre, response tracking, referrals, response templates, notifications, feedback and support analytics. I will own support access checks and keep users updated on referred cases. The Administrator will handle the case decisions.

I will deliver simplified professional recommendations, vacancy matching, skill-gap analysis and training recommendations. I will work with Rasheeth, Sundhoos and Ashfak to integrate them into the customer, professional and company workflows.
