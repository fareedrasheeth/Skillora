# Skillora Support and Recommendation Diagrams

**Team CodeX · Editable Mermaid for team and supervisor review**

These sources accompany the [SRS](../Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md), [API](../architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) and [database design](../architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md).

## Use cases

Mermaid flowcharts show actors and their proposed use cases.

```mermaid
flowchart TD
    User["Customer, Professional or Company"] --> Ticket["Create and view own tickets"]
    User --> Chat["Read and send ticket messages"]
    User --> Help["Search help and submit feedback"]
    Officer["Customer Support Officer"] --> Queue["Handle queue and ticket lifecycle"]
    Officer --> Chat
    Officer --> Content["Manage articles and templates"]
    Officer --> Metrics["Track deadlines and support analytics"]
    Officer --> Ref["Submit and track referral"]
    Admin["Administrator"] --> RefIntake["Validate linked case and process it"]
    Ref --> RefIntake
    Admin --> Controls["Govern permissions and policies"]
```

```mermaid
flowchart TD
    Customer["Customer"] --> Discover["Find eligible professionals"]
    Pro["Professional"] --> Vac["Find vacancies"]
    Pro --> Gap["Compare recorded skills"]
    Gap --> Train["Find catalogue resources"]
    Company["Company"] --> Candidates["View eligible candidates"]
    Candidates --> Decide["Make own hiring decision"]
```

## Activities

### Ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> OPEN
    OPEN --> ASSIGNED: Assign
    ASSIGNED --> IN_PROGRESS: Start
    IN_PROGRESS --> WAITING_FOR_USER: Request details
    WAITING_FOR_USER --> IN_PROGRESS: Reply or resume
    IN_PROGRESS --> REFERRED_TO_ADMIN: Submit referral
    REFERRED_TO_ADMIN --> IN_PROGRESS: Disposition recorded
    IN_PROGRESS --> RESOLVED: Record resolution
    RESOLVED --> CLOSED: Close ticket
    RESOLVED --> REOPENED: Reopen if eligible
    CLOSED --> REOPENED: Reopen if eligible
    REOPENED --> IN_PROGRESS: Current officer resumes
    REOPENED --> ASSIGNED: Assign if unassigned
```

### Support communication and referrals

```mermaid
flowchart TD
    A["Choose ticket action"] --> B{"Allowed for actor and ticket?"}
    B -->|No| E["Return safe error"]
    B -->|Message| M["Save message and any status change"]
    B -->|Referral| F["Save referral and selected evidence"]
    F --> G["Administrator validates or opens case"]
    G --> H["Administrator records disposition"]
    H --> N["Publish safe summary"]
    M --> P["Deliver message event after commit"]
```

### Article publishing and support feedback

```mermaid
flowchart TD
    Draft["Save article draft"] --> Validate{"Publishable revision?"}
    Validate -->|Yes| Publish["Publish searchable revision"]
    Validate -->|No| Draft
    Publish --> Helpful["Record published-revision feedback"]
    Resolve["Resolve ticket"] --> Check{"Creator and eligible?"}
    Check -->|Yes| Rating["Save one support rating"]
    Check -->|No| Deny["Return validation or permission error"]
```

### Matching, skill gaps and training

```mermaid
flowchart TD
    Input["Load authorised vacancy and profile"] --> Check{"Enough recorded data?"}
    Check -->|No| Unknown["Return insufficient-data state"]
    Check -->|Yes| Compare["Compare required and preferred skills"]
    Compare --> Gate{"Eligible for ranked matching?"}
    Gate -->|Yes| Rank["Rank and explain matches"]
    Gate -->|No| Omit["Omit ineligible pair from matches"]
    Compare --> Catalogue["Find active resources for known gaps"]
    Catalogue --> Output["Return ranked entries or empty result"]
```

## Sequences

### Create and assign a support ticket

```mermaid
sequenceDiagram
    actor U as Portal user
    participant S as Support API
    participant D as PostgreSQL
    actor O as Officer
    U->>S: Create ticket
    S->>D: Check references and save OPEN ticket
    S-->>U: Ticket and conversation
    O->>S: Claim eligible ticket with version
    S->>D: Save ASSIGNED change and notification event
    S-->>O: Updated ticket or conflict
```

### Ticket conversation, resolution and closure

```mermaid
sequenceDiagram
    actor U as Ticket creator
    participant S as Support API
    participant D as PostgreSQL
    actor O as Assigned officer
    U->>S: Send message in active ticket
    S->>D: Check access and persist message
    S-->>O: Authorised event after commit
    O->>S: Reply or request clarification
    S->>D: Persist message and history
    S-->>U: Authorised event after commit
    O->>S: Resolve with summary and version
    S->>D: Save resolution and feedback event
    O->>S: Close with current version
    S->>D: Save CLOSED event
```

### Refer a case to the Administrator

```mermaid
sequenceDiagram
    actor O as Assigned officer
    participant S as Support
    participant G as Administration
    actor A as Administrator
    O->>S: Submit reason and selected evidence
    S->>G: Send authorised referral intake
    A->>G: Validate link or open applicable case
    A->>G: Process case in existing workflow
    G-->>S: Safe disposition
    S-->>O: Referral status ready for follow-up
```

### Retrieve vacancy recommendations, skill gaps and training

```mermaid
sequenceDiagram
    actor P as Professional
    participant R as Recommendation API
    participant D as PostgreSQL
    P->>R: Get vacancy recommendations
    R->>D: Load eligible vacancies and recorded profile
    R-->>P: Ranked matches and reasons
    P->>R: Get selected vacancy skill gaps
    R->>D: Read authorised vacancy and canonical skills
    R-->>P: Required and preferred comparisons
    P->>R: Get training recommendations
    R->>D: Read active catalogue entries for known gaps
    R-->>P: Stored resources or empty state
```

## Classes

```mermaid
classDiagram
    direction TB
    class SupportTicket {
        state
        priority
        version
        applyTransition()
    }
    class SupportPortalService {
        claimTicket()
        sendMessage()
        referCase()
    }
    class RecommendationService {
        matchVacancies()
        compareSkills()
        recommendTraining()
    }
    class Conversation
    class Notification
    class AdministrativeCase
    class Account
    class TicketReferral
    class TrainingResource
    SupportPortalService ..> SupportTicket
    SupportPortalService ..> Notification
    SupportTicket --> Account : creator and assignee
    SupportTicket --> Conversation : ticket messages
    SupportTicket --> TicketReferral : case intake
    TicketReferral --> AdministrativeCase : confirmed link
    RecommendationService ..> TrainingResource
```

## Entity relationships

```mermaid
erDiagram
    direction TB
    ACCOUNT ||--o{ SUPPORT_TICKET : creates
    ACCOUNT o|--o{ SUPPORT_TICKET : assigned_to
    TICKET_CATEGORY ||--o{ SUPPORT_TICKET : categorises
    SUPPORT_TICKET o|--|| CONVERSATION : uses
    CONVERSATION ||--o{ MESSAGE : holds
    SUPPORT_TICKET ||--o{ SUPPORT_TICKET_EVENT : records
    SUPPORT_TICKET ||--o{ TICKET_REFERRAL : refers
    ADMINISTRATIVE_CASE o|--o{ TICKET_REFERRAL : links
    SUPPORT_TICKET ||--o| SUPPORT_FEEDBACK : receives
    TICKET_CATEGORY ||--o{ RESPONSE_TEMPLATE : groups
    ARTICLE_CATEGORY ||--o{ KNOWLEDGE_ARTICLE : groups
    KNOWLEDGE_ARTICLE ||--|{ KNOWLEDGE_ARTICLE_REVISION : versions
    KNOWLEDGE_ARTICLE_REVISION ||--o{ ARTICLE_FEEDBACK : receives
    TRAINING_RESOURCE ||--|{ TRAINING_RESOURCE_SKILL : maps
    SKILL ||--o{ TRAINING_RESOURCE_SKILL : indexes
```

The case node represents a checked reference to an applicable existing administrative record. Shared attachments, participants, notifications and event uniqueness are described in the [logical model](../architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md).

## Original artifact status

The [Interim Report figure index and originals](../Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf#page=5) and the [repository UML/ER images](../UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora) remain academic and design records.

| Figures | Status for proposal review |
| --- | --- |
| 1–4, 6–7, 21–22, 37, 42 | Original role workflows, login and verification still provide the baseline. Add support entry, role claims and permission relationships in future visual revisions. |
| 5, 16–18, 32–34, 41, 46 | Historic extended-marketplace and platform-extension context. Carry forward baseline workflows; reconcile which extensions will ship separately with the team. Add support and referral links where figures are revised. |
| 8–9, 11, 15, 23–24, 26, 38, 43 | AI-assisted intake, professional ranking and their original outputs need new visual revisions where the four-feature proposal changes those flows. Core quotation, booking and workforce relationships remain baseline references. |
| 10, 13–14, 19–20, 25, 28–30, 35–36 | Preserve existing bidding, governance, loyalty and career functions. Redraw portions showing removed AI assistance, career outputs or new administrative referral context if approved. |
| 12, 27, 31, 39–40, 44–45 | Original work execution and workforce models remain baseline references. Extend career/workforce models with resource and canonical skill relationships where applicable. |

The editable additions cover support, referral and retained recommendation flows. Redrawing existing visual assets and replacing Figma screens remain follow-up design work after approval.
