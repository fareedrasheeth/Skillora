# Skillora Support Acceptance and Traceability

**Team CodeX · Proposed scenarios for team and supervisor review**

Use a separate test account for each of the five roles plus a second company, a second ticket creator and an officer without assignment. Seed an existing governance case, response template, published and draft articles, canonical skills and active/inactive training entries. Exercise allowed and denied calls with isolated credentials. The test references below identify automated coverage.

| ID | Scenario and expected result | Requirement and design mapping |
| --- | --- | --- |
| AT-01 | A Customer submits valid intake with an authorised attachment. An OPEN ticket, conversation and creation event are saved. | CS-01, CS-10 · ticket create · support_ticket, conversation |
| AT-02 | A Professional creates a ticket and sees it under My Support Tickets. | CS-01 · ticket create/list · support_ticket |
| AT-03 | A Company representative creates a ticket in an authorised company context. Revoked membership removes that context’s access. | CS-01, NFR-CS-01 · ticket create/detail · support_ticket, company authorisation |
| AT-04 | An Officer sees only eligible queue summaries and assigned details. Another officer cannot open full details through queue membership alone. | CS-02, NFR-CS-01 · ticket list/detail · support_ticket |
| AT-05 | Eligible officer claims and prioritises a ticket. Two simultaneous claims leave one assignment and one successful claim event. | CS-02, NFR-CS-02 · assignment/triage · support_ticket_event |
| AT-06 | Creator and assigned officer exchange messages and attachments. Reconnect restores history and unread state. An unassigned observer is denied history, subscription and download. | CS-04, CS-10, NFR-CS-01 · message, conversation/read · conversation, message, file_asset |
| AT-07 | Valid transitions save history. Reject an illegal jump, stale write or late reopen. A user reply ends an eligible waiting interval. | CS-03, NFR-CS-02 · transition/message · support_ticket_event |
| AT-08 | Timed fixture confirms first reply, queue wait, deadline and net resolution time. User/admin pauses and reopened cycles follow the SRS rules. | CS-06 · dashboard/analytics · support_ticket_event |
| AT-09 | A Content Officer publishes a valid draft. Audit records the revision and normal users gain read access. | CS-05, NFR-CS-01 · article publication · knowledge_article_revision |
| AT-10 | A signed-in user searches published help, excludes drafts and records helpfulness for an accessible revision. | CS-05 · help search and feedback · knowledge_article, article_feedback |
| AT-11 | An Officer chooses an active template, edits the proposed reply and sends it. The edited text is persisted. | CS-08, CS-04 · template/list and message/create · response_template, message |
| AT-12 | The creator rates a RESOLVED/CLOSED ticket once. A second rating or rating another user’s ticket fails. | CS-09, NFR-CS-02 · ticket feedback · support_feedback |
| AT-13 | An Officer refers an IN_PROGRESS ticket with a reason and selected evidence. The ticket enters REFERRED_TO_ADMIN and the requester sees a safe status. | CS-07, CS-10 · referral create/list · ticket_referral |
| AT-14 | An Administrator links a case and records a disposition in the existing workflow. The officer can resume the support ticket and sees only the safe projection. | CS-07 · admin case-link · ticket_referral, administrative case |
| AT-15 | Officer approval of professional, company or certificate verification is denied and the record is unchanged. | CS-12, NFR-CS-01 · verification boundary · verification record |
| AT-16 | Officer dispute resolution fails. An authorised Administrator can resolve the same case. | CS-07, CS-12 · dispute boundary · administrative case |
| AT-17 | Officer account suspension or role changes fail. | CS-12, NFR-CS-01 · account/role boundary · account_role, admin audit |
| AT-18 | Officer warranty and rework decisions fail. The authorised Administrator can process them and preserve case history. | CS-07, CS-12 · warranty/rework boundary · service_case |
| AT-19 | Another user cannot open, list, subscribe to or download private tickets or referrals. Reassignment revokes former officer access. | CS-01, CS-04, NFR-CS-01 · ticket/access and files · support_ticket, file_asset |
| AT-20 | Reporting totals, averages, distributions, overdue counts, referral volume and ratings match a seeded period and respect scope. | CS-06, CS-09, CS-11 · support dashboard/analytics · ticket, events and feedback |
| AT-21 | Professional and company vacancy views enforce publication, company ownership, verification and mandatory eligibility. Matches show both skill groups and consistent explanations. | REC-07 · vacancy/candidate routes · vacancy_skill, professional_skill |
| AT-22 | A skill comparison distinguishes required and preferred matches/gaps and reports insufficient data for unknown inputs. | REC-10 · skill-gaps · vacancy_skill, professional_skill |
| AT-23 | Training recommendations return published catalogue data with free English and required-gap ordering, excluding inactive and invented entries. | REC-11 · training recommendations · training_resource and mapping |
| AT-24 | With recommendations unavailable, role-based access, ordinary discovery, service and workforce flows, administration and the independent support demo remain usable. | REC-12 · recommendation outage and ordinary actions |
| AT-25 | Provider results include at most ten eligible professionals, with rated/unrated rules, deterministic ties and genuine empty results. | REC-06 · provider recommendations · profile and verified reviews |
| AT-26 | Replaying creation, message, resolution or overdue events does not duplicate notifications; recipients with revoked access cannot open deep links. | CS-10, NFR-CS-02 · shared delivery · notification, outbox |
| AT-27 | Ticket forms and status controls support keyboard use. Measure representative actions against the original performance goal and record conditions. | NFR-CS-03 · portal screens and timing trace |

Follow the [requirements](Software%20Requirements.md), [API](../architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [entity definitions](../architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [UML and ER diagrams](../design/Support-and-Recommendation-Diagrams.md) and [screen inventory](../design/Support-Screen-Inventory.md) during review.

## Ticket workflow tests

Run [TicketWorkflowTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketWorkflowTest.java) from `backend` with `.\mvnw.cmd test "-Dtest=TicketWorkflowTest"`. The suite starts Spring Boot on a random loopback port. Each HTTP request runs in its own transaction. The tests use H2 by default. Set `TEST_DB_URL`, `TEST_DB_USER` and `TEST_DB_PASSWORD` only for a disposable PostgreSQL database.

| Scenario | What the HTTP tests verify |
| --- | --- |
| AT-01 | An unauthorised attachment is rejected. An authorised retry creates one ticket. Replaying the same request after a claim returns the original receipt and preserves the current assignment. |
| AT-26 | [TicketNotificationTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketNotificationTest.java) checks replay before and after delivery, competing deadline reports and reassignment. [TicketNotificationAccessTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketNotificationAccessTest.java) checks inbox ownership, pagination, read access and revoked ticket links. |
| AT-02, AT-04, AT-19 | A professional can page through their own search results. A stranger cannot list or open them. Officers see only summaries for eligible queues. |
| AT-03 | Another company is denied. Revoking membership also removes list, detail and creation replay access. |
| AT-04, AT-05 | A manager can assign only to an eligible officer. Two competing claims produce one winner, one conflict and one assignment event. |
| AT-05, AT-07, AT-19 | An officer changes priority and category, starts work and hands the ticket over through a manager. The former officer loses access. The new officer resolves and closes the ticket, the requester reopens it and the officer resumes. Stale and illegal updates leave the history unchanged. |

The tests substitute the JWT decoder and company membership lookup. They upload a file through the running API and verify its contents after an officer claims the ticket. [TicketAttachmentTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketAttachmentTest.java) covers file validation, message attachments, company access and reassignment.

[TicketSocketTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketSocketTest.java) uses live HTTP and STOMP connections for AT-06, AT-19 and AT-26. It checks delivery after commit, rollback, replay, reconnect, independent notification and message read markers, and loss of access. [Client tests](../../frontend/shared/test/messaging.test.js) check attachment retries, download handling, pagination, read endpoints and subscription renewal. Full device checks with shared sign-in remain outstanding.

[TicketOversightTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketOversightTest.java) verifies purpose-scoped grants, revocation, read-only access and persistent audit records for lists, details, conversation summaries, history and downloads. It also verifies that an audit failure blocks disclosure.

## Referrals and suspension appeals

Run `./mvnw.cmd test "-Dtest=ReferralWorkflowTest,SuspensionAppealTest"` from `backend` on Windows. Use a disposable database. Run `npm test` from `frontend` for the [referral client](../../frontend/shared/test/referrals.test.js) and [appeal form](../../frontend/shared/test/appeals.test.js).

| Scenario | Automated coverage |
| --- | --- |
| AT-13, AT-19 | [ReferralWorkflowTest](../../backend/src/test/java/lk/skillora/support/ticket/ReferralWorkflowTest.java) checks assignment, grants, revocation, ticket and message evidence, simultaneous submissions and requester privacy. An invalid link rolls back the ticket transition. |
| AT-14 | The same suite uses a test administration adapter to check audited reads, case linkage, version conflicts, approved updates and explicit resumption. A second referral cannot reuse the first disposition. |
| CS-07, CS-12 | [SuspensionAppealTest](../../backend/src/test/java/lk/skillora/support/ticket/SuspensionAppealTest.java) checks signed-out intake, replay, invalid uploads, ownership mismatch, verified evidence transfer, expired codes and company access revocation. No suspension decision is made by Support. |

For integration review, follow the [administrative handoff](../architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#administrative-referrals) and [signed-out appeal flow](../architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#appeals-when-sign-in-is-blocked). Live case validation, ownership verification and code delivery still need the administrative and identity integrations. Verify the connected Android screens on a device.

## Ticket timing and reporting

Run `./mvnw test "-Dtest=TicketTimingTest,TicketDeadlineTest,SupportReportingTest"` from `backend` (use `./mvnw.cmd` on Windows). Run `npm test` from `frontend` for the [shared client checks](../../frontend/shared/test/reporting.test.js).

| Scenario | Automated coverage |
| --- | --- |
| AT-08 | [TicketTimingTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketTimingTest.java) checks the warning boundary, elapsed time after priority changes, pauses and reopening. [TicketDeadlineTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketDeadlineTest.java) checks which messages count and what the queue and ticket detail expose. |
| AT-20 | [SupportReportingTest](../../backend/src/test/java/lk/skillora/support/ticket/SupportReportingTest.java) checks officer and administrator scope, revocation, historical changes, ratings, referral turnaround and weighted averages across batches. Its three-ticket example has one reopened ticket and two open tickets. The backlog is three, and one of the three tickets has reached resolution. |
| AT-26 | [TicketDeadlineTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketDeadlineTest.java) repeats deadline scans and verifies one notification per missed target and resolution cycle. |

For a manual check, use the [reporting setup](../architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#support-reporting-and-the-administration-overview). Claim a new ticket, send its first reply and refresh Dashboard. The queue wait and first response sample sizes should each increase by one. Check that the next deadline is resolution. In Reports, select the ticket's category and creation date and compare the daily table with the same filters on the admin API.

## Help Centre, templates and feedback

Run `./mvnw test "-Dtest=HelpWorkflowTest,TicketWorkflowTest,TicketFeedbackTest"` from `backend` (use `./mvnw.cmd` on Windows). The two workflow suites start Spring Boot on loopback ports with a test JWT decoder. Each HTTP call commits independently. Use a disposable database. The default is H2, and the PostgreSQL settings are the same as for the ticket tests above.

| Scenario | Automated coverage |
| --- | --- |
| AT-09 | [HelpWorkflowTest](../../backend/src/test/java/lk/skillora/support/help/HelpWorkflowTest.java) verifies draft visibility, two publications and archival against the audited actor, action and revision. Two concurrent edits at the same version produce one new revision and one stale-write conflict. |
| AT-10 | The same suite checks search before and after publication, a professional's vote on the live revision, and rejection of an old vote after the replacement goes live. [ContentAccessTest](../../backend/src/test/java/lk/skillora/support/help/ContentAccessTest.java) covers permission boundaries. |
| AT-11 | [TicketWorkflowTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketWorkflowTest.java) searches a manager's active template, sends an edited reply and checks that retiring the template preserves the message. [Template client tests](../../frontend/shared/test/templates.test.js) verify insertion into an existing draft without sending. |
| AT-12 | The ticket workflow checks a premature rating, another creator's attempt, receipt privacy and a second resolution after reopening. [TicketFeedbackTest](../../backend/src/test/java/lk/skillora/support/ticket/TicketFeedbackTest.java) covers current company access, input validation and concurrent submissions. |

Run `npm test` from `frontend` for the [shared client checks](../../frontend/shared/test/help.test.js). For a manual check, open the [connected screens](../architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md#connecting-the-ticket-screens) with separate requester and officer sessions. Confirm that a saved draft stays private, then publish it and vote as the requester. Resolve a ticket and verify the rating after refreshing. Shared sign-in and physical Android device checks remain outstanding.
