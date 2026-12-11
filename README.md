# Skillora

Skillora is a skilled-service discovery, hiring and workforce management platform that connects customers, professionals and verified service companies. Team CodeX is developing it for the IS2901 Software Development Project at the University of Moratuwa, with Cloud Solution International as the project client.

**Repository status.** This repository contains requirements, design artifacts and implementation plans. This revision proposes changes for team and supervisor review. The [original Interim Report](Docs/Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf), especially Appendix A on pages 77–79, governs the original scope and ownership. The [proposed amendments and decision log](Docs/Interim-Report-Amendments.md) explain the changes and link to the earlier drafts.

## Users and responsibilities

| Primary role | Member | Module and workflow |
| --- | --- | --- |
| Customer | Rasheeth | Customer Service Management. Discover professionals, submit requests, compare quotations, book, track work, review, request warranty assistance and use loyalty rewards. |
| Professional | Sundhoos | Professional Management. Maintain a verified profile, skills and portfolio, issue quotations, schedule work and view completed jobs, ratings and earnings. |
| Company | Ashfak (Ahmath) | Company and Workforce Management. Manage verification submissions, vacancies, applications, teams, assignments, calendars and workforce analytics. |
| Customer Support Officer | Humaidh | Customer Support and Intelligent Recommendation Management. Operate the support portal and build vacancy matching, skill-gap analysis and training recommendations. |
| Administrator | Zaara | Admin, Trust and Service Governance. Manage users, permissions, verification, categories, warranty, rework, disputes, fraud alerts, trust scores, loyalty rules and platform analytics. |

Company employees and freelancers are business relationships in the design. Extended marketplace actors and flows appear in the original reports and diagrams. The proposal introduces exactly one primary role.

## Proposed changes

Customers, professionals and companies can open support tickets, exchange messages, use the Help Centre and rate a resolved interaction. Officers can assign, prioritise and resolve general support tickets, manage articles and templates, monitor response times and analyse support activity. They can refer administrative cases and follow the referral status. The Administrator makes all governance decisions through the existing case workflows.

| Original recommendation feature | Proposed owner |
| --- | --- |
| 6 · Simplified professional recommendations | Rasheeth |
| 7 · Vacancy-to-professional matching | Humaidh |
| 10 · Skill-gap analysis | Humaidh |
| 11 · Training recommendations | Humaidh |

Sundhoos integrates professional career screens. Ashfak integrates company candidate matching. Core service, booking, workforce, administration and support workflows remain usable when recommendations are disabled or unavailable.

## Core service workflow

1. Customers browse service categories or create a request with a description, location, preferred time, budget and optional evidence. They can mark an emergency request.
2. Professionals submit itemised quotations. Customers compare and accept an offer. The booking flow checks availability and supports cancellation, rescheduling, recurring maintenance and multi-professional projects.
3. Professionals update progress and submit work evidence. Customers can track the booking, post an eligible review, submit a warranty or rework request, raise a dispute where eligible and use the loyalty wallet.
4. Verified companies publish opportunities and process applications. They manage employees, teams, workforce schedules and assignments. The Administrator handles governance and resolves referred cases through the applicable workflow.

## Architecture and roadmap

The Interim Report specifies a responsive React / Next.js frontend, Java / Spring Boot, PostgreSQL, JWT with role-based access control, WebSockets and Chart.js. The support portal uses the shared backend and communications infrastructure. Deterministic recommendations in Spring Boot and PostgreSQL are proposed as an alternative to the original Python AI service. The [architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) records that decision and the open frontend, authentication and real-time transport discussions.

1. Review the amendments, permissions, support lifecycle and integration contracts.
2. Deliver an independent support slice with ticket intake, queue, messages, lifecycle, referral and on-record access checks.
3. Add knowledge content, timing, templates, satisfaction and support analytics. Integrate support entry points in each portal.
4. Integrate and verify the four recommendations and demonstrate core workflows with the recommendations disabled.

## Documentation

| Document | Use |
| --- | --- |
| [Proposed Interim Report amendments](Docs/Interim-Report-Amendments.md) | Baseline, draft conflicts, affected sections and approval decisions |
| [Updated SRS](Docs/Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) | Proposed functional and access requirements |
| [Revised workload](Docs/Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md) | Ownership, deliverables and relative effort |
| [Recommendation implementation plan](Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) | Four features, algorithms and evaluation |
| [Architecture](Docs/architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md), [API](Docs/architecture/API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md), [database](Docs/architecture/Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md), [implementation and setup](Docs/architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) | Design and implementation contracts |
| [Editable UML and ER diagrams](Docs/design/Support-and-Recommendation-Diagrams.md), [screen inventory](Docs/design/Support-Screen-Inventory.md), [acceptance and traceability](Docs/Support-Acceptance-and-Traceability.md) | Proposed workflows, portal designs and tests |
| [Original proposal](Docs/Project%20proposal%20report%20-%20Team%20CodeX_Project%20Skillora.pdf), [original SRS](Docs/SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf), [original workload slides](Docs/Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pptx), [UML images](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora), [UI mockups](Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora) | Source material and historical design artifacts |
