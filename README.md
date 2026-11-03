# Skillora

**AI-Powered Skilled-Service Discovery, Hiring and Workforce Management Platform**

Skillora is a planned web platform that connects customers with verified skilled professionals and registered service companies. It brings service discovery, AI assistance, quotations, booking, job tracking, company recruitment and workforce management into one place.

Developed by **Team CodeX** for the **IS2901 Software Development Project** at the **Faculty of Information Technology, University of Moratuwa**, 2026, with **Cloud Solution International** as the project client.

> **Repository status:** This repository contains project documentation, an AI module implementation plan, UML and database designs, and UI mockups. Application source code, dependency manifests, automated tests and deployment configuration have not been added yet. Features and technologies described below represent planned work.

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

Finding a reliable service professional often depends on personal contacts, advertisements or social media groups. Customers have limited information about qualifications, prices, availability and previous work. Professionals need a trusted way to demonstrate their skills and find consistent work, while companies need tools to recruit and coordinate workers.

Skillora aims to address these needs through verified profiles, transparent service workflows and AI-assisted matching. Intended service categories include plumbing, electrical work, masonry, painting, carpentry, interior design, cleaning, moving, device repairs, maintenance and babysitting.

Customers can describe a problem in plain English or confirm a locally transcribed voice request. The planned guided AI assistant identifies the service category and urgency, asks follow-up questions, suggests materials and equipment, and recommends up to ten eligible professionals. Optional photo analysis provides tentative category and visible-context hints for customer confirmation. Supported tasks receive an indicative budget range; complex or uncertain work requires inspection. Customers retain control over the request, provider selection and booking.

## Users and portals

The design defines four main user roles across three portals.

| Role | Portal | Main responsibilities |
| --- | --- | --- |
| Customer | User Portal | Discover professionals, create requests, compare quotations, book services, track work and manage reviews, warranty requests and rewards. |
| Professional | Professional/Business Portal | Maintain a verified profile and portfolio, submit quotations, manage availability, complete jobs and apply for company opportunities. |
| Company | Professional/Business Portal | Submit business verification, publish opportunities, review applications, manage employees and teams, assign work and monitor performance. |
| Administrator | Admin Portal | Review verification submissions, manage users and service categories, handle disputes and warranty cases, and monitor trust, risk and platform activity. |

The AI service is a supporting system actor. The extended marketplace diagrams also introduce suppliers and equipment rental providers.

## Planned features

The [Software Requirements Specification](Docs/SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf) defines 48 functional requirements across the following areas.

| Area | Planned capabilities | SRS requirements |
| --- | --- | --- |
| Accounts and access | Registration, email verification, login, password reset, profiles and role-based access control. | FR-01–FR-06 |
| AI assistance and recommendations | Service classification, urgency detection, budget estimates, material/equipment suggestions, Top-10 professional ranking, vacancy matching, fallback behaviour and AI output recording. | FR-07–FR-13 |
| Requests, quotations and booking | Search and filters, requests with photos and location, emergency requests, itemized quotation comparison, scheduling, double-booking prevention, rescheduling, cancellations, recurring maintenance and multi-professional projects. | FR-14–FR-21 |
| Professional profiles and verification | Skills, qualifications, portfolios, certificates, administrator verification, availability calendars, completed jobs, ratings and earnings. | FR-22–FR-26 |
| Tracking and communication | Live job status, before-and-after work evidence, customer/professional chat, and in-app and email notifications. | FR-27–FR-30 |
| After-service support | Reviews and ratings for completed jobs, warranty and rework requests with evidence, and dispute tracking through resolution. | FR-31–FR-34 |
| Company opportunities and workforce | Company verification, vacancy publishing, recommended opportunities, applications, shortlisting, employee/team management, assignments, calendars and analytics. | FR-35–FR-39 |
| Loyalty programme | Points for eligible activities, a customer wallet, discount/voucher redemption and administrator-configured earning and redemption rules. | FR-40–FR-42 |
| Administration and trust | User and permission management, service categories, professional trust scores, fraud/risk alerts, platform analytics and audit logs. | FR-43–FR-48 |

### Additional scope represented in the designs

The interim report, UML diagrams and UI designs explore capabilities beyond the numbered SRS requirements:

- Freelance project bidding with AI-assisted bid comparison and customer selection.
- Professional career development, skill-gap insights, training recommendations and digital CVs.
- Material supplier discovery, price comparison, supply quotations and equipment rentals.
- B2B tender publishing, eligibility checks, proposal comparison and contract awards.
- Workforce attendance, leave and project milestone tracking.
- English, Sinhala and Tamil interfaces, optional voice input, and supported offline drafts that synchronise after reconnection.
- Payment processing and payment-status recording within the work-completion flow.

The [AI module implementation plan](Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) includes bid/tender comparison, career and training insights, trust/risk signals, English voice transcription and photo-based category hints within the six-month AI delivery scope. English is the initial AI language; Sinhala and Tamil remain later extensions. Other marketplace and platform extensions still require alignment with the SRS and their module owners. Offline draft support does not imply that booking or other live operations work without connectivity.

## Service workflow

1. **Create a request.** The customer supplies a typed description or confirms an English voice transcript, with optional photographs, location, preferred date/time and expected budget.
2. **Review AI guidance.** The assistant suggests a category and urgency, asks for missing details and retrieves relevant task guidance. The customer confirms any photo hints and the structured request. A supported task receives an itemized indicative estimate; otherwise the assistant explains that inspection is required.
3. **Find a professional.** The platform ranks suitable professionals using skills, location, availability, experience, ratings, completion history, trust score and price compatibility.
4. **Compare quotations.** Professionals submit itemized quotations. The customer compares the scope, cost, duration and applicable warranty terms before selecting an offer.
5. **Confirm a booking.** The system checks provider eligibility and availability, reserves the slot, creates the booking and notifies the parties.
6. **Track and review work.** The professional updates progress and uploads work evidence. The customer reviews the completed work and accepts it or reports an issue.
7. **Manage follow-up.** Eligible completed services support reviews and loyalty rewards. Warranty, rework and dispute workflows retain the related evidence and case history.

### Important business rules

- Only verified companies may publish vacancies and employment opportunities. Customers can create service requests, but cannot publish company job opportunities.
- AI budget estimates are indicative ranges. Professionals provide the quotations that customers review and accept.
- Estimates combine reference material prices, configured labour rates and task-specific person-hour ranges, plus applicable rentals and explicitly included charges. Reusable tool purchase prices are excluded unless purchase is part of the job. Missing essential assumptions or stale reference data prevent a full estimate.
- AI recommendations and bid analysis support decisions. Customers make the final provider or bid selection.
- Voice transcripts and photo hints require customer confirmation. Photo analysis does not diagnose hidden damage, measure dimensions or determine repair costs.
- A submitted quotation or emergency request does not confirm an appointment. Booking requires the relevant acceptance and availability checks.
- The system must prevent double booking and apply the configured rescheduling and cancellation rules.
- Reviews relate to completed jobs, and loyalty rewards follow administrator-configured eligibility rules.
- Trust and fraud indicators support human investigation. The designs require administrators to record decisions rather than letting AI impose automatic penalties or resolve disputes independently.
- If the AI service is unavailable, request creation must remain possible through a rule-based fallback or manual category selection.

## Architecture and technology

The planned architecture separates a responsive web frontend, a backend responsible for business workflows and data access, and one independent Python AI service. The frontend communicates with the backend through REST APIs. The backend calls the AI service through versioned internal APIs and controls authentication, permissions, PostgreSQL access, uploaded files and business decisions. Real-time messaging supports chat, notifications and job-status updates.

The application stack below follows the **detailed technology chapter of the interim report, Sections 3.1–3.2**, supplemented by the current **AI module implementation plan**:

| Component | Planned technology | Purpose |
| --- | --- | --- |
| Frontend | React.js / Next.js | Responsive interfaces and routing for the three portals. |
| Backend | Java / Spring Boot | REST APIs, validation and service, booking, recruitment and administration workflows. |
| Persistence | PostgreSQL with Spring Data JPA / Hibernate | Relational data, transactions and analytics queries. |
| AI service | Python 3.12, FastAPI and Pydantic | Versioned internal APIs, validated inputs and structured AI results. |
| Text understanding | scikit-learn, Sentence Transformers and PyTorch | Compare keyword, TF-IDF/logistic-regression and frozen MiniLM/logistic-regression approaches using validation data. |
| Assistant and estimation | Conversation state machine, task templates and pricing rules | Guided clarification, material suggestions and reproducible estimates from reference prices and labour ranges. |
| Matching and decision support | Shared semantic matching and explainable scoring | Professional/vacancy ranking, bid comparisons, skill gaps, training suggestions and reviewable risk signals. |
| Voice transcription | faster-whisper, `base.en`, initially CPU/int8 | Local English speech recognition with customer transcript confirmation. |
| Photo hints | CLIP ViT-B/32 | Local image/text comparison for tentative service-category and visible-context suggestions. |
| AI testing and evaluation | pytest and reproducible evaluation datasets | Regression tests, model comparisons, ranking evaluation, media benchmarks and performance checks. |
| Real-time communication | Spring WebSocket with STOMP | Chat, notifications and live status updates. |
| Authentication and authorisation | Spring Security, JWT and RBAC | Secure access for customers, professionals, companies and administrators. |
| Analytics | Chart.js | Professional, company and administrator dashboards. |
| Location | Mapping / geolocation API | Service areas, distance calculation and nearby discovery. |
| Supporting services | File storage and an email provider | Photos, certificates, portfolios, verification emails and notifications. |

**Documentation alignment:** The proposal specifies Node.js / Express.js and Socket.IO. The SRS names Java / Spring Boot in Sections 2.5–2.6 but retains Node.js / Express.js in Section 3.3 and Socket.IO elsewhere. The interim report's abstract also retains the earlier stack, while its detailed technology chapter specifies Spring Boot and Spring WebSocket. The application entries above follow that detailed chapter as a planning reference; the AI entries follow the newer implementation plan. Conflicting sections in the original documents still need to be reconciled.

### AI module approach

- **No required paid services:** Run locally on existing hardware, with CPU support. Paid inference APIs, cloud hosting and rented GPUs are outside the baseline. An online demo is optional.
- **Hybrid implementation:** Combine trained text models and pretrained embeddings with explicit pricing, eligibility and decision-support rules. A general-purpose language model is not required.
- **Full category coverage, bounded estimates:** Support the plan's sixteen-category taxonomy for classification and matching. Begin with six priced task templates and grow to approximately twelve; other tasks receive guidance and recommendations with an inspection requirement where appropriate.
- **Shared components:** Reuse matching and scoring for professionals, vacancies and bids. Keep administrators responsible for investigations and governance decisions.
- **Traceable data:** Build labelled request examples, sourced price references and separate evaluation sets. Store model, catalogue and scoring versions with results.
- **Reviewed future learning:** Record estimated, quoted, accepted and actual outcomes for later offline retraining. Models do not update automatically from live activity.

The plan selects Python 3.12 and the initial AI libraries and model candidates. Dependency versions and model revisions will be locked during implementation. Datasets, remaining runtime versions, service providers and environment configuration have not been added yet.

## Quality requirements

The SRS sets the following implementation goals:

- Responsive browser access on phones, tablets and desktops.
- Typical user actions responding within **2–3 seconds under normal load**. The AI plan adopts a target of **warm text analysis plus ranking within five seconds** on the development laptop, refining the SRS's provisional AI timing. Speech and image latency will be measured separately.
- Salted password hashes, HTTPS, authenticated APIs and role checks on protected pages and operations.
- Restricted access to certificates and personal verification documents, with secure configuration of credentials.
- Consistent transactions, regular database backups, recoverable failures and continued request creation when AI is unavailable.
- Audit records for important administrative actions and monitoring of suspicious activity.
- A modular design that can accommodate additional categories, features and AI models.

The AI plan additionally targets classification macro-F1 of at least 0.85, ranking NDCG@10 of at least 0.80 on reviewed fixtures, at most 20% word error rate on clean local English recordings, and at least 85% precision for displayed photo hints on supported visual contexts. Evaluation must also report category-level performance, abstention/coverage, noisy-input results and fallbacks. Estimates require reproducible arithmetic and independent price validation where available.

These are evaluation targets and requirements to validate during development, rather than measured results from an implemented application. The [AI plan](Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) defines the datasets, acceptance evidence and failure scenarios.

## UI designs

The repository includes **65 screen mockups** covering Explore/registration, Customer, Professional, Company and Admin experiences, plus shared messaging and notifications. Six additional images label the design sections. The customer, professional and company screens use mobile layouts, while the administration screens use a desktop layout.

<p>
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/H0%20%C2%B7%20Welcome%20to%20Skillora.png" alt="Skillora welcome screen mockup" width="220" />
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/C3%20%C2%B7%20The%20right%20people%20for%20your%20AC.png" alt="Customer professional recommendation screen mockup" width="220" />
  <img src="Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora/P0%20%C2%B7%20Ready%20for%20a%20good%20day%20of%20work_.png" alt="Professional dashboard mockup" width="220" />
</p>

View the complete [UI design collection](Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora). The screens illustrate intended behaviour and sample data.

## Documentation

| Resource | Contents |
| --- | --- |
| [AI module implementation plan](Docs/AI%20Module%20Implementation%20Plan%20-%20Team%20CodeX_Project%20Skillora.md) | Current six-month AI scope, no-paid-service architecture, selected tools, data and pricing approach, internal APIs, milestones and evaluation targets. |
| [Project proposal](Docs/Project%20proposal%20report%20-%20Team%20CodeX_Project%20Skillora.pdf) | Project background, objectives, proposed solution, original stack, twelve-month timeline and work distribution. |
| [Software Requirements Specification](Docs/SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf) | User stories, interfaces, 48 functional requirements, constraints and quality requirements. |
| [Interim report](Docs/Interim%20Report%20-%20Team%20CodeX_Project%20Skillora.pdf) | Analysis, technology choices, system design, development approach and UI appendix. |
| [Work distribution](Docs/Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pptx) | Frontend and backend responsibilities for the five team members. |
| [Use case diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Use%20case%20diagrams) | Five views covering customer services, professional careers, company operations, governance and marketplace extensions. |
| [Activity diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Activity%20diagrams) | Fifteen workflows covering registration through service delivery, rework, workforce operations and extensions. |
| [Sequence diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Sequence%20diagram) | Sixteen interaction models for authentication, AI, verification, booking, payments, support and other workflows. |
| [Class diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/Class%20diagrams) | Five structural views covering accounts, requests/AI, service transactions, workforce and platform extensions. |
| [Entity-relationship diagrams](Docs/UML%20Diagrams%20-%20Team%20CodeX_Project%20Skillora/ER%20diagram) | Five logical data-model views covering accounts, verification, AI data, transactions, careers and extensions. |
| [UI designs](Docs/UI%20Design%20-%20Team%20CodeX_Project%20Skillora) | Screen mockups and section labels for the planned interfaces. |

Start with the proposal for project context, the SRS for requirements, and the interim report and diagrams for the original design. Use the AI implementation plan for the current AI delivery decisions and the work-distribution slides for module ownership. The current completion target is six months from 21 October 2026; the proposal's original twelve-month schedule is historical. Some source sections contain draft placeholders or conflicting choices, so they should be reconciled as implementation decisions are made.

## Repository structure

```text
Skillora/
├── README.md
└── Docs/
    ├── AI Module Implementation Plan - Team CodeX_Project Skillora.md
    ├── Project proposal report - Team CodeX_Project Skillora.pdf
    ├── SRS document - Team CodeX_Project Skillora.pdf
    ├── Interim Report - Team CodeX_Project Skillora.pdf
    ├── Work Distribution - Team CodeX_Project Skillora.pptx
    ├── UI Design - Team CodeX_Project Skillora/
    │   └── Section label/
    └── UML Diagrams - Team CodeX_Project Skillora/
        ├── Use case diagrams/
        ├── Activity diagrams/
        ├── Sequence diagram/
        ├── Class diagrams/
        └── ER diagram/
```

## Getting started

At this stage, open the documents and design assets linked above to understand the project. A Markdown viewer, PDF reader, presentation viewer and image viewer are sufficient for reviewing the repository. Read the AI implementation plan before starting the AI module.

There is no runnable application or automated test suite yet. The planned AI service location is `services/ai/`; that directory has not been created. The local demo will use downloaded model assets and stored reference data, with no required paid inference or hosting. Installation commands, dependency locks, database migrations, configuration examples, development commands and deployment instructions will be added alongside the implementation.

## Project roadmap

The current project completion target is **21 April 2027**, six months from the planning date of **21 October 2026**, with interim evaluations and code reviews during development. This replaces the proposal's original twelve-month scheduling assumption.

The AI module uses the following milestones, budgeted at approximately **10 hours per week**, **260 hours in total**, including approximately **40 hours of contingency**. The other module owners need to coordinate their integration work with these checkpoints.

| Period | AI milestone | Main deliverables |
| --- | --- | --- |
| Weeks 1–4 | Typed assistant baseline | Taxonomy, API contracts, initial dataset, classifier baseline and six pricing templates. |
| Weeks 5–8 | Category coverage and matching | Full-category text coverage, professional ranking, vacancy matching and first backend integration. |
| Weeks 9–12 | Voice and photo assistance | Confirmable English transcripts, photo hints, media benchmarks and fallbacks. |
| Weeks 13–16 | Extended decision support | Bid/tender comparison, career/training insights and trust/risk signals. |
| Weeks 17–20 | Evaluation and integration | Expanded datasets, pricing review, model comparisons and cross-portal integration. |
| Weeks 21–22 | Release candidate | Feature freeze, performance checks, regression tests and documentation. |
| Weeks 23–26 | Contingency and delivery | Evaluation preparation, fixes and final reproducible demonstration. |

## Team and responsibilities

Each module owner is responsible for the related frontend, backend workflows and data, as described in the work-distribution slides.

| Team member | Index number | Module |
| --- | --- | --- |
| M F A Rasheeth | 245084M | Customer Service |
| M R H F Sundhoos | 245109X | Professional Management |
| M M M Humaidh | 245039G | AI & Smart Recommendation |
| A R A Ahmath | 245003R | Company & Workforce Management |
| M S F Zaara | 245121C | Admin, Trust & Service Governance |

**Supervisors:** Ms. Shalini Upeksha and Ms. W A G Nilnuwani.

**Client:** Cloud Solution International, Colombo, Sri Lanka.
