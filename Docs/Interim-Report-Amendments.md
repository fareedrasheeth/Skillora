# Proposed Amendments to the Skillora Interim Report

**Team CodeX · IS2901 · For team and supervisor review**

The [Interim Report](Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf), especially Appendix A on pages 77–79, governs the original scope and ownership. The [original proposal](Project%20proposal%20report%20-%20Team%20CodeX_Project%20Skillora.pdf), [original SRS](SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf) and [original workload slides](Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pptx) supply context. This proposal adds the Customer Support Officer role and requests approval for a narrower recommendation scope and a change to its architecture. The original academic submissions and design files are preserved.

## Source differences and proposed dispositions

| Topic | Original baseline | Earlier repository draft or source conflict | Disposition for this proposal |
| --- | --- | --- | --- |
| Ownership | Appendix A assigns customer profiles/reviews/loyalty to Rasheeth, professional portfolios/quotations/scheduling to Sundhoos, company profiles/recruitment/workforce to Ashfak, AI to Humaidh and governance to Zaara. | The 2 and 5 December allocations shift multiple profiles, discovery and recruitment to Sundhoos, after-service and loyalty to Ashfak, and shared access or payment work to Humaidh. | Restore Appendix A ownership for the four existing roles. Assign Humaidh an independent support module and three recommendation features. |
| Recommendation ownership | Humaidh’s original module owns professional ranking and vacancy matching as part of broad AI delivery. | The prior plan gives 6 to Sundhoos, 7 to Humaidh, and 10/11 to Zaara. | Propose 6 for Rasheeth and 7/10/11 for Humaidh. Sundhoos and Ashfak integrate their respective views. |
| Governance | Appendix A and SRS FR-32–34, FR-42–48 cover governance case handling, trust/fraud, loyalty rules, roles, verification and analytics. | The updated SRS removes AI-generated trust/fraud signals and treats additional alerting as undecided. Workload drafts move case logic to Ashfak. | Preserve Zaara’s original processing and decision authority, including FR-45 trust calculation and FR-46 suspicious-activity alerts. The proposed AI reduction only affects AI-generated signals. |
| Client and identity | Interim Report §3.1 and SRS §2.6 specify responsive React/Next.js and JWT/RBAC. | The 5 December drafts add React Native / Expo Android and secure browser session cookies. Earlier documents refer to four roles with three portal groupings. | Preserve the responsive web and JWT baseline. Add the officer workspace to the shared frontend and a fifth primary role. Consider native Android and changes to credential transport separately. |
| Backend | Interim Report §3 and original SRS §2.6 specify Java/Spring Boot. | The original proposal’s stack and original SRS §3.3 list Node.js/Express. | Follow the Interim Report’s Spring Boot baseline. |
| Recommendation architecture | Interim Report §3.1.4 and §3.6 specify a separate Python AI service. | The AI plan still includes a Python runtime and MiniLM experiment, while the architecture/SRS drafts place structured rules in Spring Boot. | Seek approval for the Spring Boot/PostgreSQL rules used for all four retained features. |
| Real-time | Interim Report §3.1.5 names Spring WebSocket/STOMP. The abstract and original SRS name Socket.IO. | Sources describe different real-time implementations. | Reuse a single authorised transport. Use §3.1.5 as the provisional design reference and confirm the transport. |
| Deployment | Original SRS §2.6 assumes browser access and connectivity. | The 5 December draft mandates a self-contained local setup and Android on the local network. | Document local development without making local-only deployment a release requirement. Confirm hosting separately. |
| Marketplace and commercial drafts | The Interim Report documents extended marketplace concepts and original payment/commission, recurring service, project, tender and related workflows in its diagrams. | The later drafts promote Company Employee to a separate portal/role row and propose detailed crew reservation, affiliation, freelance scope and external payment/commission rules. | Preserve baseline workflows and source artifacts. Treat the later role model and detailed changes to settlement, commissions, scheduling and contract design as separate proposals. Suppliers, equipment rental providers and finance officers receive no additional primary role here. |

## Interim Report sections affected

| Section | Proposed amendment and review artifact |
| --- | --- |
| Abstract and Chapter 1 | Add the support role and amend AI-related descriptions only after approval. Preserve the service-discovery, hiring, workforce and platform-governance objectives. |
| Chapter 3 §§3.1–3.3 and §§3.5–3.6 | Add officer inputs/outputs, shared communications, JWT/RBAC responsibilities and recommendation independence. Record the Python-to-Spring Boot proposal. See [architecture](architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md). |
| Chapter 4 | Add support requirements, permission boundaries, ticket/referral data and career views. See the [SRS](Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md), [API](architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [entities](architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) and [diagram sources](design/Support-and-Recommendation-Diagrams.md). |
| Chapter 5 | Plan the independent support implementation and acceptance sequencing. [Implementation and local setup](architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) and [acceptance scenarios](Support-Acceptance-and-Traceability.md) specify planned work. |
| Appendix A, pages 77–79 | Replace Humaidh’s original contribution paragraph only when amendments are approved. Preserve the four other original ownership assignments, with support/career integration additions. See [revised workload and proposed contribution](Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md). |
| Appendices B–D | Add a [UI inventory](design/Support-Screen-Inventory.md), proposed roadmap and SRS amendment. Update final visual artifacts and academic submissions through team review. |

## Requirements carry-forward

| Original SRS ID | Treatment in this proposal |
| --- | --- |
| FR-01–06 | Retain registration, email verification, JWT authentication, hashed passwords, RBAC, recovery and profiles. Add controlled officer assignment and record access under CS-01/02/12 and NFR-CS-01. |
| FR-07–09 | Request approval to defer automatic classification, urgency inference, budget estimation and material/equipment suggestions. Retain plain text requests, manual categories, emergency marking and itemised quotations under the service workflow. |
| FR-10–11 | Proposed delivery changes map to REC-06 and REC-07. Vacancy eligibility requirements can include existing qualification, experience, location and availability conditions where established. |
| FR-12–13 | Proposed optional recommendations use ordinary flows during outages and reviewed rule fixtures for evaluation. See REC-12 and AT-21–25. |
| FR-14–21 | Retain category browsing, service requests, emergency marking, itemised quotations, bookings, duplicate-reservation prevention, cancellation/rescheduling, recurring maintenance and multi-professional project requirements. |
| FR-22–30 | Retain profiles, certificates, availability, verification, job history, job progress, evidence, service conversations and in-app/email notifications. CS-04 and CS-10 add distinct support events. |
| FR-31–34 | Retain reviews, warranty, rework, disputes, evidence, case history and administrative notification. CS-07 adds intake and a case reference. |
| FR-35–39 | Retain company registration/verification, publication restriction, opportunity applications, workforce and reporting. REC-07/10/11 are optional additions and refinements. |
| FR-40–48 | Retain loyalty, category and account operations, permissions, trust scores, fraud alerts, platform analytics and administrative audit. CS-07 adds referral integration and CS-11 adds separately scoped support reporting. |
| FR-49–56 in the earlier draft | Earlier draft labels for career and commercial design are historical references. Proposed career changes use REC IDs. Other design proposals require separate approval. |

## Decisions requested

1. Approve the five-role proposal, officer scope and Zaara’s retained governance boundaries. Confirm who can claim, triage, reassign, review or audit support records and who may edit the training catalogue.
2. Approve the four retained recommendations, ownership and proposed deferrals. Confirm deterministic Spring Boot/PostgreSQL delivery, candidate visibility, mandatory eligibility and catalogue design.
3. Confirm the case linking/evidence policy, retention, response and resolution targets, priority changes, pause policy and reopening window. Recheck Humaidh’s scope after the first integrated slice.
4. Confirm real-time transport, final hosting target, scope changes to earlier client and commercial proposals, and the remaining UML/Figma updates. Obtain team and supervisor sign-off before treating the proposal as approved.

## Earlier repository drafts

The source snapshots below document unapproved alternatives:

- [2 December workload proposal](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) and [its original PDF](Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pdf)
- [5 December workload proposal](New%20Workload%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md)
- [Earlier recommendation plan](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) and [earlier updated SRS](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md)
- [Earlier architecture](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md), [API](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [database](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) and [implementation draft](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md)
- [Earlier README](https://github.com/fareedrasheeth/Skillora/blob/af97c4c02a1944ae2b6625e5d954bc75d08060c8/README.md)
