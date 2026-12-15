# Zaara · Frontend Work

**Module:** Admin, Trust and Service Governance  
**Scope:** Administrator web portal screens and interactions owned by Zaara. This checklist covers frontend work; backend APIs, persistence and enforcement remain separate deliverables.

Use the [Administration designs](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/README.md#admin), [work distribution](Work%20Distribution.md), [software requirements](../requirements/Software%20Requirements.md#permission-boundary), and [API conventions](../architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) as references. Match the shared Work light/dark themes and responsive Web patterns in the design handoff.

## Portal foundation

- [ ] Add an Administrator workspace shell with navigation to review, verification, cases, warranty/rework, risk, accounts/roles, service categories, loyalty rules, audit and analytics.
- [ ] Show navigation and actions according to the signed-in Administrator's capabilities. Treat server authorization as authoritative; handle denied and expired access clearly.
- [ ] Build shared page patterns for searchable/filterable tables, pagination, status and priority badges, detail panels, confirmation dialogs, form validation, notifications and loading, empty, error and retry states.
- [ ] Keep administrative case details and decisions separate from support tickets. Use safe referral summaries and authorized case links; never expose private case notes or verification documents in support projections.

## Administration screens

| Screen | Frontend work | Design |
| --- | --- | --- |
| Review Centre | Show governance queues and priority summaries; link to the relevant verification or case review. | [13 · Review centre](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/13-review-centre.png) |
| Referral Intake | Review the referral summary, validate or link it to an existing case, or route it into the appropriate administrative workflow. Show safe status and validation/conflict feedback. | [14 · Referral intake](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/14-referral-intake.png) |
| Verification Queue | Filter professional, company and certificate submissions; inspect authorized evidence; request corrections, approve or reject with a recorded reason. | [15 · Verification queue](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/15-verification-queue.png) |
| Cases & Disputes | Search and review cases, evidence and history; record authorized investigation outcomes and decisions. | [16 · Cases & disputes](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/16-cases-disputes.png) |
| Warranty & Rework | Review direct customer requests and referred cases; inspect booking/evidence context; approve or reject rework and record the outcome. | [17 · Warranty rework](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/17-warranty-rework.png) |
| Risk Alerts | Review fraud and suspicious-activity alerts, supporting evidence and trust context; record investigation and authorized enforcement actions. | [18 · Risk alerts](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/18-risk-alerts.png) |
| Accounts & Roles | Find accounts, inspect permitted account/role state, provision or revoke support permissions and record reasons for sensitive changes. | [19 · Accounts & roles](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/19-accounts-roles.png) |
| Service Categories | Create, edit, activate or deactivate categories while showing validation and preserving references to existing records. | [20 · Service categories](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/20-service-categories.png) |
| Loyalty Rules | View and manage authorized earning/redemption rules with clear validation and confirmation for changes. | [21 · Loyalty rules](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/21-loyalty-rules.png) |
| Audit Log | Search and filter administrative actions; display actor, time, operation, target and recorded reason without offering mutation controls. | [22 · Audit log](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/22-audit-log.png) |
| Platform Analytics | Display platform measures for registrations, verifications, bookings, disputes, warranty/rework, risk alerts and account actions; include the agreed support aggregates with clear scope and period. | [23 · Platform analytics](../design/reference/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/06-web/admin/23-platform-analytics.png) |

## Cross-screen behaviour and acceptance

- [ ] Require deliberate confirmation for consequential actions such as approval/rejection, suspension/enforcement, role changes and category/rule deactivation. Capture required reasons and show the result returned by the server.
- [ ] Handle stale records and concurrent decisions by refreshing the affected item and explaining that it changed; do not imply a failed or denied action succeeded.
- [ ] Restrict evidence previews and downloads to authorized administrators; show unavailable, loading and access-denied states without leaking protected data.
- [ ] Make tables, forms, dialogs and navigation keyboard accessible, with visible focus, labels and announced validation/status messages.
- [ ] Verify desktop and narrower responsive layouts, both Work themes, empty/loading/error states, filtering/pagination, validation, denied actions and successful flows against seeded test records.

## Ownership boundaries

- Zaara owns the Administrator portal and the decision screens above. Humaidh owns support tickets, referral submission, support lifecycle and support analytics; Zaara's referral intake processes the administrative handoff and returns only an authorized status projection.
- Sundhoos owns professional and certificate submissions; Ashfak owns company submissions; their screens submit records for Zaara's verification workflow.
- Rasheeth owns direct customer warranty intake; Zaara owns review and decision in the shared administrative workflow.
- The frontend presents permitted actions and feedback. Backend authorization, decision rules, audit history and record integrity must be enforced by the relevant APIs.
