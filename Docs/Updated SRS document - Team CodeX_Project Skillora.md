# Skillora Software Requirements Specification

**Team CodeX | Project Skillora**

**5 December 2026 | Updated draft for team review**

Skillora lets customers hire skilled professionals and companies, and helps companies schedule crews, recruit employees and contract freelancers. This revision carries forward the original requirements affected by the latest project decisions. The [original SRS](SRS%20document%20-%20Team%20CodeX_Project%20Skillora.pdf) remains the source for historical requirements and context. The [architecture](architecture/System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) describes how the products meet the requirements below.

## Users, interfaces and constraints

| Actor | Interface | Main responsibilities |
| --- | --- | --- |
| Customer | Android app | Discover providers, submit requests, compare quotes, book services, approve work, post reviews and request support. |
| Independent or freelance professional | Android app | Maintain a profile and availability, quote for work, submit evidence, apply for opportunities and perform contracted work. |
| Company employee | Android app | Sign in as a professional, accept company invitations, view assigned work and report progress. The profile shows active company affiliation. |
| Company manager | Next.js web app | Manage a verified company, quotes, staff, crews, projects, vacancies, contractors and company records. |
| Platform administrator | Next.js web app | Verify users and companies, administer catalogues and accounts, review cases and inspect audit records. |

The Android app uses React Native, Expo and TypeScript. Both apps use the same Spring Boot REST API and PostgreSQL database. The final deliverable is self-contained on the local network. All payment settlement occurs externally. Skillora records the amounts and payment states. Recommendation features use recorded data and structured rules.

## Functional requirements

### Accounts, profiles and verification

| ID | Requirement and acceptance condition |
| --- | --- |
| FR-01, FR-02, FR-06 | People can register, verify their email, manage their contact details and reset a forgotten password. Protected actions require an eligible account. |
| FR-03, FR-04, FR-05 | One account can authenticate on web and Android with email and password. Store salted password hashes. The browser uses a secure session cookie, Android uses short-lived access tokens and the backend enforces role and record permissions. |
| FR-22, FR-23, FR-24 | Professionals can record skills, qualifications, service areas and portfolio evidence, submit certificates and manage their availability. |
| FR-25, FR-35 | Administrators can review professional and company verification submissions, record a decision with a reason and display the verification result to the applicant. Show verification badges on approved records. |
| FR-43, FR-44, FR-47, FR-48 | Administrators can control account status and roles, maintain service categories, view operational metrics and audit important actions. |

### Provider discovery and career support

| ID | Requirement and acceptance condition |
| --- | --- |
| FR-10, FR-14 | Let the customer choose a service category and area and optionally request availability. Recommend up to ten active, verified professionals from the matching area and category, sorting rated profiles by rating and review count and putting unrated profiles afterwards. Show an empty state when no professional matches. |
| FR-11 | Match open vacancies at verified companies against structured profile and vacancy data. Enforce explicit eligibility requirements before ranking. Explain matched and missing required/preferred skills and use the same matching rules for professional and company views. |
| FR-13 | Evaluate retained recommendation behaviour with reviewed fixtures. Include input cases with missing skills, closed vacancies, inactive companies and ranking ties. |
| FR-49 | Compare recorded profile skills with a selected vacancy and report matched and missing skills by required/preferred status. Handle vacancies with insufficient data. |
| FR-50 | Suggest active resources from the maintained training catalogue for missing recorded skills. Prioritise free English resources and show the relevant skills and cost label. |

### Service requests, booking and completion

| ID | Requirement and acceptance condition |
| --- | --- |
| FR-15, FR-16 | The customer selects a category and provides a description, location and optionally photos, preferred time and budget. An emergency flag is selected by the customer and can change priority. |
| FR-17, FR-18 | Eligible professionals and companies can submit itemised quotes. The customer can compare them and accept a quote with an agreed appointment time. |
| FR-19, FR-51 | Support direct bookings and company bookings. Confirmation requires an accepted quote, agreed time and named professionals. All assignments reserve availability by professional identity across direct bookings, employee work and freelance work. If any slot conflicts, the booking remains unconfirmed and no partial crew reservation is saved. |
| FR-20, FR-21 | Support cancellation, rescheduling, recurring services and multi-professional projects. The backend rechecks availability when reserving a new slot or generating a visit. Detailed policies need team approval. |
| FR-26, FR-27, FR-28 | Show job progress, completed work, ratings and earnings summaries to the appropriate users. Assigned professionals can update progress and submit before-and-after evidence. |
| FR-52 | Require the customer to approve completion on both routes. The assigned professional submits completion evidence for direct work. The designated crew lead submits evidence for company crew work. A requested correction keeps the work open for follow-up. |
| FR-29, FR-30 | Provide customer/provider chat and in-app and email notifications for relevant events, such as quotes, confirmation, cancellation, progress and completion. Agree local delivery and testing arrangements. |
| FR-31, FR-32, FR-33, FR-34 | Allow reviews of eligible completed jobs, evidence-backed warranty and rework requests, and disputes. Notify administrators and preserve the case history through resolution. |
| FR-40, FR-41, FR-42 | Award points for eligible actions, show a points balance, support redemption and let administrators manage the rules. Repeating the same earning or redemption request preserves a consistent balance. |

### Recruitment and workforce

| ID | Requirement and acceptance condition |
| --- | --- |
| FR-36, FR-37 | Allow only verified companies to publish employment or contract openings. Professionals can browse and apply. Company staff can review, shortlist and decide, with results visible to the applicant. Prevent duplicate applications. |
| FR-38, FR-53 | Managers can invite employees to join their company, manage teams, schedule assignments and view workforce calendars. Employees accept with their own professional account, see their work on Android and have a visible active company affiliation. Revocation removes company-specific access. |
| FR-39 | Company managers can view workforce and project metrics scoped to their own company. |
| FR-54 | For work that calls for multiple professionals, allow a company to assign a crew of named members with one lead. Require each member to be eligible and all schedules to be available before confirming. |
| FR-55 | Verified companies can recruit freelance professionals for workforce shortages. Both parties agree to terms covering either one specific job or several assignments. A contractor can see their own agreed or assigned work and shares the same availability calendar as an independent professional. |
| FR-56 | Record the company-to-freelancer contract payment and professional-to-platform commission as separate obligations with independent amounts and states. People settle both payments outside Skillora. Preserve the records and authorised updates so amounts and payment history can be checked later. |

## Requirements changed since the original SRS

| Original references | Current treatment |
| --- | --- |
| FR-07, FR-08, FR-09, FR-12 | Manual category selection, customer urgency and itemised quotes cover the applicable workflows. Automatic classification, urgency scoring, material/equipment hints and AI estimation are removed. The recommendation features run on structured data. |
| FR-10, FR-11, FR-13 | Provider ranking is simplified, vacancy matching is structured and evaluation focuses on those rules. The former separate AI service and model experiment are outside the agreed design. |
| FR-45, FR-46 | AI-generated trust and fraud signals are removed. Keep verification, human case review and audit history. Any additional rule-based fraud alerting requires a separate scope decision. |
| FR-49 to FR-56 | New requirement IDs cover career support, shared booking and approval rules, affiliation, crews, contract hiring and external payment records. |

The earlier reduced recommendation scope also removed AI chat assistance, AI bid/tender comparison, voice transcription and photo interpretation. Ordinary user-to-user chat and evidence uploads remain. Supplier and rental marketplaces, separate tender/bidding products, offline synchronisation, and similar extensions shown in older diagrams require team scope approval.

## Non-functional requirements and acceptance

| Area | Requirement or verification |
| --- | --- |
| Access and data protection | Use HTTPS in the final deployment. Hash passwords, expire sessions and protect private documents. Test browser and Android access, including another company's data, revoked employee membership and wrong-role approval attempts. |
| Integrity and recovery | Keep booking, payment and loyalty updates consistent under failure and retries. Test concurrent and overlapping crew reservations against PostgreSQL. Document and test restoration of the database and protected uploads. |
| Performance | Carry forward the original 2–3 second response target for ordinary actions. Record the demo machine, data volume, network and workload when measuring. Report actual results. |
| Usability | Provide loading, empty, validation and failure states on both apps. Show role-appropriate controls, local times, explicit currencies, and recorded reasons or next actions where relevant. |
| Maintainability | Describe REST operations, DTOs and errors in the shared OpenAPI contract. Keep schema changes in versioned migrations and include sample fixtures for cross-module testing. |
| Delivery | Run locally from documented prerequisites and seeded data. Verify the Android build and web dashboard against the same running API, including direct and company booking, contract recruitment and payment tracking. |

Before final sign-off, confirm booking/cancellation and recurrence policies, contract amendment and end rules, commission calculation and settlement verification, file retention, communication delivery, and any remaining policy details recorded in the architecture. The [implementation guide](architecture/Implementation%20and%20Local%20Setup%20-%20Team%20CodeX_Project%20Skillora.md) maps the requirements to build and verification stages.
