# Skillora

**Skilled-Service Discovery, Hiring and Workforce Management**

Skillora is a planned web and Android platform that connects customers with verified skilled professionals and service companies. It supports service discovery, quotations, direct and company bookings, crew scheduling, and recruitment for both employment and freelance contracts. Structured recommendations help professionals find vacancies, identify recorded skill gaps and discover training resources.

Developed by **Team CodeX** for the **IS2901 Software Development Project** at the **Faculty of Information Technology, University of Moratuwa**, 2026, with **Cloud Solution International** as the project client.

> **Repository status:** The repository contains requirements, architecture drafts, UML diagrams and UI mockups. Application directories are placeholders. Use the [implementation and local setup draft](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) to review the proposed build and verification sequence.

## Contents

- [Overview](#overview)
- [Users and portals](#users-and-portals)
- [Planned features](#planned-features)
- [Service workflow](#service-workflow)
- [Architecture and technology](#architecture-and-technology)
- [Quality requirements](#quality-requirements)
- [UI designs](#ui-designs)
- [Documentation](#documentation)
- [Repository structure](#repository-structure)
- [Getting started](#getting-started)
- [Project roadmap](#project-roadmap)
- [Team and responsibilities](#team-and-responsibilities)

## Overview

Customers often depend on personal contacts, advertisements or social media groups to find service professionals, with limited information about qualifications, availability and previous work. Professionals need a trusted way to demonstrate skills and find work, while companies need tools to recruit and coordinate workers.

Skillora aims to address these needs through verified profiles, transparent service workflows and company recruitment tools. Service categories include plumbing, electrical work, masonry, painting, carpentry, interior design, cleaning, moving, device repairs, maintenance and babysitting, alongside the extended categories recorded in the project designs.

Customers manually select a service category and area, view verified professionals, compare quotations and book services. Professionals receive relevant company vacancies, identify skills missing from their recorded profiles and discover suitable training resources.

## Users and portals

The web and Android apps use the same Skillora accounts and backend.

| Role | App | Main responsibilities |
| --- | --- | --- |
| Customer | Android | Find providers, request services, compare quotes, book, approve completed work and manage reviews and support requests. |
| Independent or freelance professional | Android | Maintain a profile and availability, quote for work, complete jobs, apply for openings and carry out contract assignments. |
| Company employee | Android | Accept an employer invitation with their own professional account, view assigned jobs and update progress. An affiliation badge identifies their company on the professional profile. |
| Company manager | Web | Manage the company, quotes, employees, crews, vacancies, contracts and work schedules. |
| Platform administrator | Web | Review verification submissions and cases, manage users and catalogues, and view audit records. |

An affiliated professional can take both direct customer bookings and company assignments. Both routes use the same professional identity and availability calendar.

## Planned features

### Recommendations

The four retained features use structured rules and recorded data in Spring Boot and PostgreSQL. The [updated SRS](Docs/Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) defines their current scope.

| Original feature number | Retained feature | Planned behaviour |
| --- | --- | --- |
| 6 | Simplified professional recommendations | Filter active, verified professionals by the selected service category and area, optionally filter availability, then sort by rating and review count. Return up to ten results. |
| 7 | Vacancy matching | Match professionals with verified-company vacancies using skills and job requirements, with explanations for both professionals and companies. |
| 10 | Skill-gap insights | Compare recorded profile skills with a selected vacancy and show matched/missing required and preferred skills. |
| 11 | Training recommendations | Retrieve relevant resources from a curated catalogue for the identified skill gaps, prioritising free English resources. |

### Platform workflows

| Area | Planned capabilities |
| --- | --- |
| Accounts and access | Registration, email verification, login, password reset, profiles and role-based access control. |
| Requests, quotations and booking | Manual service requests, itemised quotes, direct and company bookings, named crews, rescheduling, cancellation, recurring maintenance and projects. |
| Professional profiles | Skills, certificates, portfolios, administrator verification, availability, completed jobs, ratings and earnings. |
| Tracking and communication | Job status, before-and-after evidence, customer approval, chat and notifications. |
| After-service support | Reviews, warranty/rework requests and dispute handling. |
| Companies and workforce | Verification, employee invitations, company affiliation, teams and crews, employment and freelance vacancies, applications, contracts and workforce schedules. |
| Payment tracking | Record payments settled outside Skillora. Track each company-to-freelancer contract payment and the professional-to-platform commission as separate obligations. |
| Loyalty and administration | Eligible rewards, account/permission controls, service categories, administrative reviews and audit records. |

## Service workflow

1. **Request a service.** The customer selects the category and area, supplies the job details and contacts a professional directly or requests the service through a company.
2. **Compare and accept quotes.** Professionals and companies submit itemised offers. The customer compares the scope, cost, duration and terms.
3. **Confirm the booking.** Confirmation requires an accepted quote, an agreed time and named professionals. A company can nominate multiple professionals and one lead. Spring Boot reserves all crew members' time together and rejects a conflicting booking without saving partial reservations.
4. **Track and approve the work.** The assigned professional or crew lead submits evidence. The customer approves completion or requests a correction on either booking route.
5. **Manage follow-up.** Eligible customers can leave reviews or use warranty, rework and dispute workflows. Applicable rewards follow the recorded completion.

### Important business rules

- Verified companies can publish employment or contract openings. A freelance agreement can cover one specific job or several assignments, as agreed by the company and freelancer.
- The company pays the agreed contract amount to the freelancer, and the freelancer pays Skillora its usual commission. Both payments happen externally and their statuses are recorded independently in Skillora.
- Professional search uses the selected category and area. If the customer requests a time, only professionals with confirmed availability appear. Booking confirmation checks availability again.
- Companies make hiring decisions. Vacancy matches explain how recorded skills relate to the requirements, and training suggestions link to stored catalogue entries.

## Architecture and technology

The Next.js web app and React Native Android app call one Spring Boot backend. Spring Boot owns authentication, authorisation, business workflows and data access. The [system architecture draft](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) records the agreed design and the remaining choices for team review.

| Component | Planned technology | Purpose |
| --- | --- | --- |
| Web app | Next.js and TypeScript | Company management and platform administration. |
| Android app | React Native, Expo and TypeScript | Customer, independent professional, employee and freelance workflows. |
| Shared backend | Java and Spring Boot | Application modules, business rules and access control. |
| Data store | PostgreSQL | Shared records and transactional booking reservations. |
| Client contract | REST and JSON under `/api/v1`, described in OpenAPI | Shared endpoint and DTO definitions for both apps. |
| Authentication | Spring Security | Email/password sign-in, secure browser session cookies and short-lived Android access tokens. The backend checks roles, membership and record access. |
| Recommendations | Structured rules in Spring Boot and PostgreSQL | Provider discovery, vacancy matching, skill gaps and curated training resources. |
| Deployment | Self-contained local installation | The web app, API and database run on a local machine. The Android app connects to the API over the local network. |

## Quality requirements

- Evaluate the original 2–3 second response target for ordinary actions and document the local test conditions.
- Verify that direct, employee and contractor bookings share the same calendar and that concurrent requests cannot reserve overlapping time.
- Test record-level authorisation on both apps, including revoked employee access, cross-company data and customer-only completion approval.
- Check deterministic recommendations, expected skill gaps, useful empty states and training links drawn from the catalogue.
- Verify HTTPS, password hashing, protected uploads, audit history and repeatable database and file backup/restore.

## UI designs

The repository includes **65 screen mockups** and six section-label images covering Explore/registration, Customer, Professional, Company, Admin, messaging and notifications.

<p>
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/H0%20%C2%B7%20Welcome%20to%20Skillora.png" alt="Original Skillora welcome screen mockup" width="220" />
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/C3%20%C2%B7%20The%20right%20people%20for%20your%20AC.png" alt="Original professional recommendation mockup requiring alignment with simplified search" width="220" />
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/P0%20%C2%B7%20Ready%20for%20a%20good%20day%20of%20work_.png" alt="Original professional dashboard mockup" width="220" />
</p>

The [UI design collection](Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora) illustrates the original design and sample data. Screens containing the removed assistant, estimates, AI-fit percentages or media analysis need alignment with the revised scope; they are not current feature commitments.

## Documentation

### Full-project drafts

| Resource | Contents |
| --- | --- |
| [System architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) | Agreed design, proposed module boundaries and outstanding decisions. |
| [API conventions and DTOs](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) | Proposed REST conventions, endpoints, DTOs and error responses. |
| [Implementation and local setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) | Proposed delivery sequence, local runbook, sample data and acceptance checks. |
| [Database models and entities](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) | Proposed relationships, shared booking reservations and record constraints. |
| [Updated SRS](Docs/Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) | Current requirements and changes from the original SRS. |
| [New workload distribution](Docs/New%20Workload%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) | Proposed ownership and handoffs for team approval. |

### Earlier plans and design references

| Resource | Contents |
| --- | --- |
| [2 December work distribution (PDF)](Docs/Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pdf) / [editable version](Docs/Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) | Earlier allocation and shared interfaces. |
| [AI module implementation plan](Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) | Earlier four-feature plan. Its separate AI service and model experiment were superseded by structured matching. |
| [Project proposal](Docs/Project%20proposal%20report%20-%20Team%20CodeX_Project%20Skillora.pdf) | Original background, objectives, proposed solution, twelve-month timeline and work distribution. |
| [Software Requirements Specification](Docs/SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf) | Original user stories, interfaces, 48 functional requirements, constraints and quality requirements. |
| [Interim report](Docs/Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf) | Analysis, technology choices, system design and original UI appendix. |
| [Original work distribution](Docs/Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pptx) | Earlier ownership, superseded by the revised work-distribution document. |
| [Use case diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Use%20case%20diagrams) | Five original views of customer services, careers, company operations, governance and extensions. |
| [Activity diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Activity%20diagrams) | Fifteen original workflows. |
| [Sequence diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Sequence%20diagram) | Sixteen original interaction models. |
| [Class diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Class%20diagrams) | Five structural design views. |
| [Entity-relationship diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram) | Five logical data-model views. |
| [UI designs](Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora) | Original screen mockups and section labels. |

## Repository structure

```text
Skillora/
├── README.md
├── apps/
│   ├── admin/
│   └── mobile/
├── database/
├── Docs/
│   ├── architecture/
│   ├── Updated SRS document - Team CodeX_Project Skillora.md
│   ├── New Workload Distribution - Team CodeX_Project Skillora.md
│   ├── UI Design - Team CodeX_Project Skillora/
│   └── UML Diagrams - Team CodeX_Project Skillora/
└── services/
    └── api/
```

Application, service and database directories are empty workspace placeholders; Git does not preserve empty directories by itself. Documentation links use the Git-tracked `Docs/` spelling; a Windows working copy may display that folder as `docs/`.

## Getting started

Start with the [updated SRS](Docs/Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) and [system architecture draft](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md). Review the [proposed setup and delivery sequence](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) before scaffolding. Runnable setup commands and test instructions will accompany the application code.

## Project roadmap

The overall project target remains **21 April 2027**. The implementation draft proposes the following build order.

| Stage | Goal | Main deliverables |
| --- | --- | --- |
| 1 | Shared foundations | Local setup, authentication, OpenAPI examples and shared demo data. |
| 2 | Discovery and booking | Profiles, discovery, requests, quotes and conflict-safe direct and crew bookings. |
| 3 | Recruitment and contracts | Applications, matching, company affiliation, freelance assignments and external payment records. |
| 4 | Completion and support | Customer-approved completion, communication, reviews, cases and loyalty. |
| 5 | Local acceptance | Test Android and web against the same backend, restore a backup and rehearse the local demo. |

## Team and responsibilities

The [new workload distribution](Docs/New%20Workload%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) proposes the following responsibilities for team approval. Each member owns the screens, API behaviour, data changes, tests and documentation for their assigned workflows.

| Team member | Workload | Proposed responsibility |
| --- | --- | --- |
| Humaidh | Heavier | Identity, local setup, communications, structured vacancy matching and external payment tracking. |
| Rasheeth | Heavier | Requests, quotes, shared availability, booking, recurring work and customer-approved completion. |
| Ashfak | Heavier | Company workforce, crews, projects, freelance contracts and after-service workflows. |
| Zaara | Lighter | Administration, verification, catalogues, skill gaps and training recommendations. |
| Sundhoos | Lighter | Profiles, discovery, vacancies, applications and reviews. |

**Supervisors:** Ms. Shalini Upeksha and Ms. W A G Nilnuwani.

**Client:** Cloud Solution International, Colombo, Sri Lanka.
