# Skillora Support Screen Inventory

**Team CodeX · Proposed UI design inventory for team and supervisor review**

Use the [existing Skillora mockups](reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora) as references for portal navigation, form patterns, timeline views, cards and status labels. Use the existing dark green desktop sidebar, light panel surfaces, text-labelled status chips and timeline components. On narrow screens, reuse the shared portal navigation and stacked cards. This inventory describes screens and states for later Figma work.

## Customer Support Officer portal

| Screen or view | Main actions and states | Requirements |
| --- | --- | --- |
| Support Officer Dashboard | Totals by status, overdue and upcoming work, recent activity, timing averages and satisfaction. Links open a filtered queue. | CS-06, CS-11 |
| All Support Tickets | Filter permitted queue items by status/category/priority and search visible fields. Show assigned, unassigned, empty and restricted views. | CS-02 |
| Assigned Support Tickets | Show tickets assigned to the signed-in officer, with deadline indicators. | CS-02, CS-06 |
| Support Ticket Details | View authorised context and attachments, history, next valid actions and resolution. Refresh on stale write. | CS-03 |
| Support Chat | Ticket conversation, message timestamps, unread marker, attachments, template insertion and reconnect state. | CS-04, CS-08 |
| Ticket Assignment and Priority | Claim or assign according to capability, set priority and category and show a lost-claim message. | CS-02 |
| Administrative Referral Form | Select case type, enter reason, select permitted evidence and supply an existing-case hint when available. | CS-07 |
| Referral Status | Show intake, linkage and safe disposition. Provide authorised links for Administrative case handlers in their own workspace. | CS-07 |
| Help Centre Management | Search drafts and published articles, manage categories and surface article feedback. | CS-05 |
| Create or Edit Help Article | Draft, preview, publish or archive a revision. Show conflicts and preserve existing published content while editing. | CS-05 |
| Response Template Management | Search and categorise templates. Create, edit, activate or deactivate. | CS-08 |
| Support Feedback Dashboard | Review scoped ratings, comments and totals by reporting period. | CS-09, CS-11 |
| Support Analytics | Filter volume, categories, priorities, resolution rate, response/resolution time, overdue, satisfaction and referrals. | CS-06, CS-11 |
| Notifications | Use shared notification inbox and safe deep links. | CS-10 |
| Support Officer Profile | Use the shared account profile for permitted contact and preferences. Role grants use Administration. | CS-12, NFR-CS-01 |

## Customer, Professional and Company portal views

| Screen or view | Main actions and states | Requirements |
| --- | --- | --- |
| Create Support Ticket | Enter subject, description, category and permitted attachments. Capture company context when acting for an authorised company. | CS-01 |
| My Support Tickets | List own records and show state, unread indicator and last activity. | CS-01, CS-04 |
| Support Ticket Details | View history, reply, attach evidence, see safe referral status and reopen if eligible. | CS-03, CS-04, CS-07 |
| Contact Support | Route to ticket intake, active conversation or Help Centre. | CS-01, CS-12 |
| Help Centre | Search categories, FAQs and articles. Mark a published article as helpful or unhelpful. | CS-05 |
| Submit Support Feedback | Rate one resolved ticket with optional comments. Display confirmed and already-submitted states. | CS-09 |

## Related design updates

| Original design reference | Proposed update |
| --- | --- |
| Customer C1–C3 and C22 | Add category/area and optional availability. Use a genuine empty state. Map broad AI prompts and estimated outputs to historical scope pending approval. |
| Professional P6–P7 | Show matched and missing recorded skills, incomplete information and catalogue-sourced training. Integrate unavailable states and ordinary vacancy browsing. |
| Company vacancy and applicant screens B2–B5 | Update the existing candidate view with recorded matches and missing data. Remove percentage labels from the proposed view and keep company hiring actions in the existing workflow. |
| Shared S0/S1 messaging and notifications | Reuse patterns for support chat and notifications with ticket-specific access and history. |
| Customer C11 and Administrator A4–A6 | Keep direct warranty and rework in the customer journey and decisions in the administrative screens. Add a distinct general-support entry and administrative referral intake. |

Remaining visual work includes officer portal and cross-portal wireframes, responsive states, accessibility review, error/empty flows and clickable prototypes. Reuse real UI component conventions when the shared application is implemented.
