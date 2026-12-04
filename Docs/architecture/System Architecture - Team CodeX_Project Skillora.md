# Skillora System Architecture

**Team CodeX | Project Skillora**

**5 December 2026 | Draft for team review**

This document records the decisions agreed for the full project and proposes how to organise the code around them. The [updated SRS](../Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) defines the required behaviour.

## Agreed architecture

```mermaid
flowchart LR
    A[Next.js web app] -->|HTTPS REST API| C[Spring Boot]
    B[React Native Android app] -->|HTTPS REST API| C
    C --> D[(PostgreSQL)]
```

| Component | Responsibility |
| --- | --- |
| Web app | Next.js and TypeScript for company managers and platform administrators. |
| Mobile app | React Native, Expo and TypeScript for Android. Customers, professionals and company employees use it. Freelancers use their professional account to receive contract assignments. |
| Application backend | One Spring Boot application owns authentication, authorisation, state transitions, schedule reservations, recommendations and data access. |
| Database | One PostgreSQL database is the source of truth for accounts, workflow records and shared professional availability. |
| Client contract | Both apps use JSON over REST under `/api/v1`. OpenAPI describes the public API. |
| Deployment | A self-contained local installation of the web app, API and database serves the Android app on a reachable development network. |

Both apps sign in to the same person account. Web uses a secure session cookie and Android sends a short-lived access token. Each protected action checks the relevant role, record ownership and active company relationship on the backend. Employee powers come from an accepted company invitation. A professional's active company affiliations appear on the profile as a company badge. Verification approval is recorded independently.

## Proposed module boundaries

| Module | Owns | Supplies to other modules |
| --- | --- | --- |
| Identity and access | Accounts, authentication, email verification, recovery and platform roles | Current account identity and session state |
| Profiles and discovery | Customer addresses, professional portfolios, company profiles, reviews and provider discovery | Professional identity and eligible profile summaries |
| Administration and catalogues | Verification, categories, skills, training resources, account controls and audit views | Eligibility and canonical catalogue identifiers |
| Service delivery | Service requests, quotations, booking, availability, reservations and completion | Booking eligibility, verified completion and availability checks |
| Workforce and projects | Company invitations and memberships, teams, crews, project milestones and freelancer contracts | Authorised company context and eligible crew members |
| Recruitment and career | Employment and contract vacancies, applications, matching, skill gaps and training suggestions | Accepted applications and recorded skill matches |
| Commercial records | External payment declarations, commission status and confirmation history | Contract and booking payment summaries |
| After-service | Warranty, rework, disputes and loyalty | Case status and reward history |
| Communications | Chat, notifications and shared file access | Message history, delivery status and purpose-scoped file references |

Keep the modules in one Spring Boot codebase. Each module writes its own records and exposes application services for operations that span modules. For example, Workforce identifies eligible crew members, while Service Delivery reserves their time. Both operations must agree on the same professional IDs. Keep business rules in Spring Boot so the apps present the same permissions and outcomes.

## Cross-module workflows

### Service delivery and scheduling

1. The customer selects a service category and sends a request directly to a professional or to a company. Eligible providers can respond with itemised quotations.
2. Before confirmation, the booking needs an accepted quote, an agreed time and named professionals. A direct booking names the professional. A company booking can name a crew, with one professional designated as lead.
3. The backend verifies eligibility and reserves every named professional in one transaction. A conflict aborts confirmation for the entire booking. Direct, employee and contractor work all use the same professional identity and reservation records.
4. The assigned professional or crew lead submits completion evidence. The customer approves completion on both routes or requests a correction. The manager can monitor company work.

### Hiring, contracts and money

- A verified company publishes an employment or contract opening and reviews applications. An accepted applicant can receive an employee invitation or agree to a freelance contract, depending on the opening.
- A freelance agreement may cover one named job or multiple assignments under the agreed terms. It grants job-specific access, and assigned work uses the same availability calendar.
- Money moves outside Skillora. The company pays the freelancer, who then pays the platform commission. The backend tracks the two obligations and their payment histories independently.

### Recommendations

The Spring Boot application runs all four retained features on the same PostgreSQL data. Provider discovery uses category, service area, optional availability, rating and review count. Vacancy matching and skill gaps use recorded requirements and the canonical skills catalogue. Training suggestions link to curated resources for missing skills. Matching results are advisory and include reasons.

## Decisions to review before implementation

| Topic | Proposal or question |
| --- | --- |
| Protected uploads | Use private local storage with PostgreSQL metadata for the local deployment. Agree upload limits, retention and backup procedure. |
| Communications | Agree how to deliver chat, in-app and email events locally. A local mailbox can support verification and reset during the demo. |
| Client sessions | Agree web/API routing, local HTTPS trust, token renewal and revocation, and cookie/CSRF configuration together. |
| Booking policy | Agree limits for cancellation, rescheduling, recurring visits and customer approval timeframes before committing their detailed state transitions. |
| Payment evidence | Confirm the commission rate source, who confirms settlement, when the records become payable and how corrections are approved. |
| Contract policy | Confirm allowed amendments, ending a multi-job agreement and the effect on already-confirmed assignments. |

Continue with the [API conventions and DTOs](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [database models and entities](Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) and [implementation and local setup](Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md).
