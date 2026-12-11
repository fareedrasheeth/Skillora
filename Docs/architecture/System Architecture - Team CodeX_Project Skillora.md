# Skillora System Architecture

**Team CodeX · Proposed architecture amendment for team and supervisor review**

The [Interim Report, Chapter 3](../Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf#page=17) specifies responsive React / Next.js portals, one Java / Spring Boot backend, PostgreSQL, JWT with RBAC, WebSockets and Chart.js. This design adds the officer workspace to those portals. The React Native / Expo Android split, browser session cookies and local-only deployment in earlier drafts require separate discussion. The [amendment log](../requirements/Interim%20Report%20Amendments.md) records the source differences.

```mermaid
flowchart LR
    Web["Five responsive portals"] -->|"JWT and REST"| API["Shared Spring Boot API"]
    Web <-->|"Authorized subscriptions"| RT["Shared WebSocket transport"]
    API --> DB[("PostgreSQL")]
    API --> RT
    API --> Files["Protected file storage"]
```

| Component | Responsibility |
| --- | --- |
| React / Next.js | Use shared layout, forms and status components for the officer workspace and user support views. Display only actions the user can request. |
| Spring Boot | Resolve the signed-in account and permissions. Modules validate record ownership and transitions and expose shared services for cross-module calls. |
| PostgreSQL | Store authoritative workflow state, immutable history, shared identity/skill references and catalogue records. |
| Real-time and notifications | Reuse shared communication and delivery infrastructure. Chapter 3 specifies Spring WebSocket with STOMP. The abstract says Socket.IO. Use Chapter 3 as the provisional design reference and confirm the transport with the team. |
| Analytics | Use Chart.js as recorded in the baseline. Support aggregates are scoped separately from platform analytics. |
| Protected files | Reuse file metadata and downloads with explicit purpose and business-record access checks. |

## Module boundaries

| Module | Interface |
| --- | --- |
| Customer Service Management · Rasheeth | Support entry and ticket views, customer intake for warranty and service issues, and customer search with feature 6 integration. |
| Professional Management · Sundhoos | Support entry and ticket views, professional profile and skills, calendar and career-screen integration. |
| Company and Workforce Management · Ashfak | Support entry and ticket views for an authorised company representative, vacancy requirements and candidate-screen integration. |
| Customer Support and Intelligent Recommendation Management · Humaidh | Own support ticket actions, knowledge content and support analytics. Integrate shared identity, messages, files and notifications. Supply features 6/7/10/11 and maintain the training catalogue. |
| Admin, Trust and Service Governance · Zaara | Own administrative decisions and audit, permissions, verification, fraud, trust, warranty, rework and disputes. Provide a referral intake interface and a safe status projection. |

## Support data flow and access

- Queue visibility and detailed ticket participation are separate grants. A ticket creator or assigned officer can open details. An authorised queue manager or Administrator can use audited oversight where granted. For a company ticket, revalidate the creator’s company authorisation whenever they access it.
- The application saves ticket/message changes, history and durable delivery events in one transaction. Real-time subscribers receive their authorised event only after commit. Reconnect loads persisted history and unread state. Reassignment, loss of role or membership revokes access at the server, including open subscriptions.
- Support uses a separate conversation type and ticket access policy on shared messaging, attachments and notifications. Notifications link to the authorised record and omit private message or case evidence from push and email payloads.
- Referral accepts minimum necessary support context. The administration module validates or supplies the case reference. The officer and requester receive a safe status projection. Any selected support evidence is available to the assigned administrative case handler through audited grants.
- Support and administrative lifecycles are independent. Referrals can be processed in ordinary administrative workflows. Administrative service requests such as warranty retain their direct entry points.
- Recommendation operations are optional in-process reads over canonical skills and vetted records. This proposed change removes the Python runtime from the four-feature delivery design once approved. Core application flows continue through ordinary forms and listings when those reads are disabled.

See [API conventions](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [data model](Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [setup](Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) and [editable diagrams](../design/Support-and-Recommendation-Diagrams.md).
