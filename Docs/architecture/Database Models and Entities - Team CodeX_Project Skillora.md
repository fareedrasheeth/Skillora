# Skillora Database Models and Entities

**Team CodeX · Proposed logical-model amendment for team and supervisor review**

The support model reuses baseline accounts, role grants, conversations, files, notifications, case records and career data. UUID primary keys and UTC timestamps are proposed conventions. This document specifies the additions and relevant shared relationships. See the [Interim Report ER figures 42–46](../Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf#page=69) for baseline relationships and the [editable ER diagram](../design/Support-and-Recommendation-Diagrams.md#entity-relationships) for the new relationships.

## Shared entities and authoritative references

| Existing logical record | Use |
| --- | --- |
| `account`, `account_role` and company authorisation | Identify creators, assignees, content authors and reviewers. Support grants are controlled by Administration. Company context remains tied to company and acting account. |
| `conversation`, `conversation_participant`, `message` | Reuse the shared storage with SUPPORT purpose. Persist message sequence, author, timestamps and read pointer per participant. Existing service chat uses its own purpose and authorisation rules. |
| `file_asset` and typed attachment links | Reuse protected file metadata and storage. Distinguish ticket description, ticket message and administrative referral evidence. Create links only after validating actor, parent and allowed file purpose. |
| `notification` and delivery events | Reuse user-scoped notifications. Enforce uniqueness by source event, recipient and channel. Use an after-commit or transactional delivery mechanism with durable retries. |
| `service_case`, verification and other administrative case records | Administration owns the case and its history. Link referrals through checked foreign keys to the applicable record type or an existing case registry. Use explicit typed FKs if no registry exists. |
| `professional_profile`, `professional_skill`, `vacancy`, `vacancy_skill`, `skill`, `skill_alias` | Use the canonical skill IDs already shared by profiles and vacancy requirements. Store required or preferred status on vacancy skills. Keep vacancy publication and company verification on the authoritative records. |

## Support entities

| Record | Keys, relationships and requirements |
| --- | --- |
| `ticket_category` | PK `id`. Required name, normalised name unique, active flag and timestamps. Deactivation preserves existing references. |
| `support_ticket` | PK `id`. FKs `creator_account_id`, `category_id`, nullable `creator_company_id`, nullable `assigned_officer_id`, unique required `conversation_id` to one SUPPORT conversation. Required subject, description, priority, state, version and timestamps. Resolution summary required for RESOLVED/CLOSED. Store response/assignment milestones, current cycle and target values or derive from event history. Use queue/creator indexes on state and update time. |
| `support_ticket_event` | PK `id`. Required `ticket_id` and actor-account FK for human actions. Stores version, sequence, kind, timestamp, old and new values, reason and resolution summary where applicable. Unique `(ticket_id, event_sequence)` and `(ticket_id, ticket_version, kind)`. Tracks creation, status, category, priority, assignment and reopening changes. |
| `conversation_participant` | PK `(conversation_id, account_id)`. Each member's `last_read_sequence` starts at zero. Check current ticket access as well as membership. |
| `support_reporting_access` | PK `(account_id, role_name, category_id)`. Administration grants aggregate access by category. The role must match the caller's token. Officers also need active queue access. Disabling a grant takes effect on the next request. |
| `support_oversight_access` | PK `(admin_account_id, purpose, ticket_id)`. Administration grants or revokes access for an individual ticket and purpose (`AUDIT` or `REFERRAL`). Only active rows apply. Oversight creates no conversation membership. |
| `support_oversight_audit`, `support_oversight_audit_ticket` | One event per authorised oversight read, keyed by request UUID. Stores administrator, timestamp, purpose, reason, operation and optional file UUID. Each returned ticket has one target row keyed by request and ticket UUID. Grant revocation preserves historical events. |
| `message` | PK `id`, FK `conversation_id`. Positive `message_sequence` is unique within each conversation. A sender's `request_key` is unique across message submissions. Keep the sender's account ID when reassignment removes membership. Store the send time, optional text and information request flag. |
| `message_attachment` | PK `(message_id, file_id)`. The message FK links each file to its reply. Unique `(message_id, file_position)` preserves file order. Account and file FKs await the shared tables. |
| `support_notification_outbox` | Pending delivery with a ticket FK, source event, recipient, channel, kind, creation time, attempt count and next eligible attempt. The source is a ticket history ID, message ID, ticket ID for one feedback request, or a missed deadline ID. |
| `support_notification_event` | PK `(source_event_id, channel)` and ticket FK. Reserve the source once per channel in the same transaction as its recipients. Preserve this record after successful delivery or suppression. |
| `support_notification` | Delivered in-app entry with the original delivery ID, delivery time and optional first read time. The inbox and outbox each enforce uniqueness by source event, recipient and channel. Both omit message text, names, reasons and evidence. |
| `ticket_referral` | PK `id`; FKs to source ticket, submitting officer, administrative case once linked and selected evidence links. Required case type, reason, safe state, version and timestamps. Optional link until intake. Partial unique constraint on active referral per ticket. Use PENDING, LINKED and DISPOSITION_RECORDED for the support projection. Administrative decision details remain in the case record. |
| `support_feedback` | PK and FK `ticket_id` for one rating per ticket. Creator account FK, rating integer 1–5, optional comment and required submission time. Check eligible ticket status and creator in the feedback write transaction. |
| `support_content_access` | PK `(account_id, capability)`. Administration grants and revokes `MANAGE_CONTENT` for officers and `REVIEW_HELP` for administrators. Each grant requires the corresponding current role and an active row. |
| `article_category`, `knowledge_article`, `knowledge_article_revision` | PKs on each. Category name normalised unique. Article references category, acting author and current draft/published revision as applicable. Revision has required title/body and version/time, unique `(article_id, revision)`. State supports DRAFT, PUBLISHED and ARCHIVED. Public queries read only the published revision of a published non-archived article. |
| `article_publication_audit` | Each successful publication or archive records the request UUID, acting account, time, action, article version and affected revision. The article and revision must match. |
| `article_feedback` | Composite PK `(revision_id, account_id)` with FKs, boolean helpful and timestamp. |
| `response_template` | UUID key, `ticket_category` FK and managing account UUID pending the shared account table. Required title and body, active flag, optimistic lock version and timestamps. Templates default to inactive in storage. A sent reply stores the edited text independently of the template. |
| `training_resource`, `training_resource_skill` | Resource PK `id`. Required title, provider, reviewed URL, language, cost category, active flag, version and last-reviewed date. Mapping PK `(resource_id, skill_id)` with FKs to resource and canonical skill. Audit resource and mapping changes. |

Support ticket priority values are LOW, MEDIUM, HIGH and URGENT. Ticket statuses and transitions follow the [SRS](../requirements/Software%20Requirements.md#ticket-lifecycle). Store status and transition history in one transaction with a version or conditional lock. Referral linking and case authorisation happen in that same database through the administrative service. Concurrent claims, state changes and repeated feedback must leave one consistent result.

## Access, audit and timing

- Check access through the parent ticket for details, messages, files and referrals. Queue browsing returns a minimal projection and does not automatically grant detail access. Apply the current assignment and company membership facts at read time.
- Audit permission changes, queue assignments, transitions, content publication, administrative referral linkage, case handoffs and exceptional oversight access. Store actor, time, operation, reason when required, target and request ID. Keep raw messages in message storage and private case evidence in protected file references.
- Derive SLA pauses from ordered status events, honour UTC offsets and keep the original first-response and resolution-cycle history. If deadlines are persisted as projections, update them in the same transaction as the event. Deduplicate overdue delivery by ticket, cycle and target.
- Confirm case-link schema, retention policy, reference deletion rules, approved target hours and catalogue permissions before writing migrations. Test FK enforcement, conditional writes, unique constraints, tenant isolation and reporting on PostgreSQL fixtures.

See the [API contracts](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) and [acceptance scenarios](../requirements/Support%20Acceptance%20and%20Traceability.md).
