# Skillora Implementation and Local Setup

**Team CodeX · Proposed implementation sequence for team and supervisor review**

The repository at the time of this proposal contains documentation and design artifacts. The paths, dependency pins and commands below are implementation decisions to document when source code is added. The baseline is the responsive React / Next.js frontend, shared Spring Boot API and PostgreSQL. See the [architecture](System%20Architecture%20-%20Team%20CodeX_Project%20Skillora.md) for the open deployment and transport decisions.

## Local setup plan

1. Agree the frontend/backend directory names, Java/Node/PostgreSQL versions, versioned migrations and build commands. Commit wrappers, dependency locks and example configuration when scaffolding begins.
2. Run a disposable PostgreSQL database with fictional accounts, separate support and administrator permission sets, verified and unverified companies, vacancies, skills and curated test resources. Provide migrations and repeatable seeds. Keep live secrets and real verification files out of source control.
3. Start one Spring Boot instance and one responsive web application. Configure JWT signing, allowed origins, real-time authentication, private attachment storage and a local notification sink from development configuration. Document startup, prerequisites and failure recovery alongside the first runnable build.
4. Add independent recommendation switches and exercise their enabled and unavailable paths. Recommendation features in this proposal use PostgreSQL and the existing backend process.
5. Demonstrate shared support messaging, notification delivery and case referral with separate user, officer and admin sessions. Verify the baseline user journeys separately. Document database and file backup/restore procedures when the respective workflows are implemented.

## Delivery sequence

| Stage | Deliverable | Evidence to collect |
| --- | --- | --- |
| Foundation | Role and capability contracts, ticket/referral states, exposed identifiers, fixtures and owner handoffs | Reviewed SRS, API and data contract, approved authority matrix and local startup after implementation |
| Support slice | Ticket intake, queue and claims, detail, chat, status history, basic dashboard and administrative referral | Independent role-to-role demo with recommendations disabled, including denial checks |
| Support operations | Help Centre, templates, notifications, deadline tracking, feedback, dashboard and reports | Reconnect, duplicate, timing, content and analytics checks on seeded records |
| Recommendation integration | Provider discovery, vacancy/candidate matches, skill gaps and training resources | Deterministic ties, eligibility, incomplete data, real catalogue links and graceful unavailability |
| Review and demo | Cross-portal regression, role separation, recovery and documentation handoff | Repeatable setup, reviewed acceptance results and team/supervisor decisions |

## Verification plan

Use Spring Boot integration tests against real PostgreSQL for concurrent claims, transitions and referral/feedback uniqueness. Exercise authorised and denied reads for REST, real-time and file access. Check browser flows for each role, with cross-company records and revoked assignment/membership fixtures. Test entitlement changes during a live support conversation and reconnect against saved history. Review rollout with the existing Administrator case owner.

Use the [acceptance and traceability plan](../requirements/Support%20Acceptance%20and%20Traceability.md) for scenario coverage. No application tests are present at this revision.
