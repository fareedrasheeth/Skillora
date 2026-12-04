# Skillora Implementation and Local Setup

**Team CodeX | Project Skillora**

**5 December 2026 | Implementation draft**

The goal is a repeatable local build of the Next.js web app, React Native Android app, Spring Boot API and PostgreSQL database. Use the [updated SRS](../Updated%20SRS%20document%20-%20Team%20CodeX_Project%20Skillora.md) for expected behaviour and the [API](API%20Conventions%20and%20DTO%20-%20Team%20CodeX_Project%20Skillora.md) and [database](Database%20Models%20and%20Entities%20-%20Team%20CodeX_Project%20Skillora.md) drafts to agree shared interfaces before coding.

## Proposed repository layout

| Path | Contents |
| --- | --- |
| `apps/admin/` | Next.js web app. Main route groups for company managers and platform admins. This path reuses the existing placeholder. |
| `apps/mobile/` | React Native and Expo app. Route groups for customer and professional workflows, including company assignments. |
| `services/api/` | Spring Boot modules, REST adapters, migration scripts and integration tests. |
| `database/` | Development fixtures and documented backup/restore workflow. |
| `Docs/architecture/` | Architecture, API, entity and local setup references. |

Agree the final paths, Java/Node/PostgreSQL and Android build versions, package manager and CI commands in the first foundation review. Commit dependency locks, the Java build wrapper and environment examples alongside the initial app code. Never commit local passwords, signing keys, tokens or real verification documents.

## Build and integration sequence

Ownership below follows the [proposed workload distribution](../New%20Workload%20Distribution%20-%20Team%20CodeX_Project%20Skillora.md).

| Stage | Work and handoffs | Exit check |
| --- | --- | --- |
| 1. Shared foundation | Humaidh coordinates local runtime, identity and initial OpenAPI wiring. Zaara and Sundhoos agree catalogue, profile and verification fixtures. All owners review shared IDs and cross-module references. | A fresh PostgreSQL database migrates and seeds. Android and web reach the same API and can sign in with different test roles. |
| 2. Discovery to booking | Sundhoos and Zaara deliver provider eligibility and category/area browsing. Rasheeth implements requests, quotes, the shared calendar and booking state. Ashfak supplies company membership, named crews and lead assignment checks. | Direct and company quotes can both become booked work. Two simultaneous attempts for overlapping time can confirm at most one booking, and an unavailable crew member causes the whole confirmation to fail. |
| 3. Recruitment and contracting | Sundhoos supplies vacancy and application interfaces. Ashfak handles accepted agreements, invite-based employee onboarding and contractor eligibility. Humaidh integrates structured matching and payment-status records. Zaara integrates skill gaps and training resources. | A company recruits a freelancer for one job or multiple assignments, schedules eligible work and records the external payment and commission separately. |
| 4. Completion and support | Rasheeth connects progress, evidence and customer decisions. Ashfak connects projects, warranty/rework, disputes and loyalty. Sundhoos connects eligible reviews and histories. Humaidh supplies chat/notifications and file access. Zaara delivers relevant admin controls and audit views. | A company crew and a direct provider can both complete work with customer approval. Users can see relevant evidence, notifications, reviews and after-service records. |
| 5. Full local acceptance | Each owner exercises their features on the client used by the relevant role. Run the cross-module suite, restore a backup and rehearse the demonstration from a clean setup. | A teammate can start the system from source, install Android, use the web dashboard and complete the agreed workflows on the same local data. |

Start each connected feature by agreeing the input, response, permission boundary and one failure example. Frontend owners can build using agreed OpenAPI examples and sample records while API owners implement database constraints and endpoint tests. Include the affected migrations, API examples, screens and failure checks in the relevant pull requests.

## Proposed local runbook

The repository currently has app and service placeholders. The commands and configuration in this section describe the intended runbook. Verify them against the scaffold before teammates rely on it.

1. **Prepare tools.** Install the team-pinned JDK, Node.js, PostgreSQL and Android tooling. Use an Android emulator or a test device on the same reachable development network as the host.
2. **Prepare PostgreSQL.** Start the local database. Create the development database and a dedicated app user. Set the connection URL, user and password through local environment configuration. Keep the database port local to the host.
3. **Prepare the application.** Add the local web origin, API base URL, allowed demo hostname, credentials, token/session settings and protected-file path to the environment files described by the scaffold. Use different values for development and the final demo.
4. **Start the backend.** From `services/api/`, the proposed Windows command is `.\mvnw.cmd spring-boot:run` if the team approves Maven. Apply versioned migrations at startup and load the demo fixture set as an explicit development step. Verify the agreed health endpoint before starting the clients.
5. **Start web.** From `apps/admin/`, install locked dependencies and run the agreed web development script. Route web/API traffic through the local hostname set up for the demo so the browser can use the secure session cookie.
6. **Start Android.** From `apps/mobile/`, install locked dependencies and use the Expo Android workflow chosen for the scaffold. Configure the Android API base URL to a reachable address on the host. Verify the final installable Android build against the same API.
7. **Verify local HTTPS and persistence.** Agree a trusted local certificate setup for the browser and Android build. Limit network exposure to the ports needed for the demo. Restart the API and clients and confirm that booking, contract and payment records persist. Restore the agreed database and upload backup into a disposable local environment.

### Fixture set

Include fictitious accounts for a customer, independent professional, invited employee, company manager, freelancer and administrator. Include a verified and an unverified company, a named two-person crew, a conflicting booking, a published employment vacancy, a contract opportunity, and training resources tied to recorded missing skills. Use fake files and references for verification and payment evidence.

### Cross-module acceptance checks

- An employee accepts an invitation, receives a visible company affiliation and can open their own assignments on Android. A manager outside the company cannot inspect them. Revoking membership removes company-specific access.
- A customer books a professional directly. A company then tries to schedule that professional at the same time and receives a conflict. Move to a free interval and verify the whole crew reservation is saved.
- A freelancer accepts a single-job contract and a multi-assignment contract in separate fixtures. Confirm assignments against the agreed terms. Declaring the company's payment has no effect on the commission's recorded status.
- Submit completion evidence as the direct professional or company crew lead. Verify only the booking customer can approve it, and a repeated approval cannot duplicate completion events or rewards.
- Check that recommendation results are deterministic for the fixtures, that missing skill explanations reflect recorded data and that resource links resolve to the curated catalogue entries.
- Verify protected file access, restart persistence and a clean backup/restore without using real credentials or personal documents.
