# Skillora Code Review Guideline

Use this checklist before submitting or reviewing a Skillora change. It adapts the IS 2901 Code Review Evaluation Criteria to this project's Java/Spring Boot backend, JavaScript React/React Native clients, shared client code, and database migrations.

## Review principles

- Review against the change's stated purpose, the applicable requirements, and existing API and architecture conventions.
- Focus feedback on correctness, maintainability, and evidence. Do not equate lines of code with contribution.
- Identify concrete problems and their impact; distinguish required fixes from suggestions.
- Do not assume a preview or proposed API contract is a live, authenticated workflow.
- Do not include credentials, tokens, or other secrets in code, commits, or public client configuration.

## Section A: Code formatting and practices — 15 points

### 1. Formatting — 3 points

- [ ] Code uses consistent indentation, spacing, and readable line breaks.
- [ ] Related logic is laid out clearly; formatting does not obscure control flow.
- **Scoring:** 0 = difficult to read; 2 = generally readable with inconsistencies; 3 = consistently clear and well structured.

### 2. Naming conventions — 3 points

- [ ] Names describe the responsibility and meaning of variables, functions, classes, components, and database fields.
- [ ] Names follow the surrounding language and project conventions and are consistent across layers.
- **Scoring:** 0 = unclear or inconsistent names; 2 = mostly appropriate with minor inconsistencies; 3 = clear and consistent throughout.

### 3. Comments and documentation — 3 points

- [ ] Comments explain non-obvious intent or constraints, rather than restating the code.
- [ ] Remove stale, misleading, or commented-out code.
- [ ] Update directly related API, setup, or feature documentation when behavior or contracts change.
- **Scoring:** 0 = comments are missing where needed or mostly irrelevant; 2 = useful but inconsistent; 3 = concise, accurate, and helpful.

### 4. Avoiding hardcoding — 3 points

- [ ] Environment-specific values and secrets come from configuration or secure runtime providers, not source code.
- [ ] Reused or domain-significant values are named constants or configuration where that improves clarity and safe changeability.
- [ ] Necessary literals (for example, ordinary local calculations) are not extracted mechanically without a reason.
- **Scoring:** 3 = no inappropriate hardcoded values; otherwise identify the specific value and safer source.

### 5. Separation of concerns and organization — 3 points

- [ ] Backend responsibilities remain in the appropriate API/controller, service, persistence, and validation layers.
- [ ] Frontend presentation, state, and API access are organized consistently with the existing feature and shared-client patterns.
- [ ] Database changes are expressed through the project's migration approach and kept separate from unrelated application logic.
- **Scoring:** 0 = concerns are mixed and difficult to maintain; 2 = some separation with avoidable coupling; 3 = clear, modular responsibilities.

## Section B: Meaningful system contribution — 25 points

Assess the value and completeness of the change, not its size.

- [ ] The change implements a meaningful requirement or fixes a real defect.
- [ ] Related layers and handoffs are consistent (for example, API contract, backend behavior, client usage, and persistence).
- [ ] The change integrates with existing behavior instead of introducing a disconnected duplicate path.
- [ ] The implementation includes the necessary edge cases, states, and migration or compatibility considerations.
- [ ] The pull request or submission explains what was contributed and points to relevant tests or evidence.

**Scoring:** 7 = minimal contribution; 15 = moderate contribution; 25 = significant, meaningful, and integrated contribution. Explain the score using the actual behavior delivered; do not score by lines changed alone.

## Section C: Understanding, testing, modification, and reliability — 60 points

### 1. Understanding and appropriate data types — 15 points

- [ ] The author can explain the change's flow, important decisions, and interactions with existing modules.
- [ ] Types fit the data and its use; avoid lossy conversions, needless precision, and wasteful database representations.
- [ ] Database string fields use appropriate variable or fixed-width types for their actual semantics (do not use `CHAR` by default for variable-length values).
- [ ] API request and response shapes match the documented contract and callers.

### 2. Testability and tests — 15 points

- [ ] Important behavior can be tested independently without unnecessary external services or hidden global state.
- [ ] Tests cover the introduced or corrected behavior, including relevant boundary and failure cases.
- [ ] Tests are deterministic and do not depend on real credentials or production data.
- [ ] The author can identify which test or check demonstrates the change works.

Run the smallest applicable checks, and report results:

- Backend: from `backend`, run `.\mvnw.cmd test`.
- Frontend: from `frontend`, run `npm test` and `npm run lint`; run `npm run build:web` or `npm run bundle:android` when the affected target warrants it.
- Database-dependent or deployment-sensitive changes: note that automated backend tests use H2 in PostgreSQL compatibility mode; validate against PostgreSQL when the change affects production-driver, locking, or migration behavior.

### 3. Ability to modify and maintain — 15 points

- [ ] The author can make a reasonable follow-up change without breaking unrelated behavior.
- [ ] Logic is understandable and avoids unnecessary duplication, coupling, or unexplained special cases.
- [ ] Configuration, feature flags, and extension points are used consistently with the surrounding project.
- [ ] Any intentional behavior change and its affected callers are clearly identified.

### 4. Error handling and input validation — 15 points

- [ ] External and user-provided input is validated at the appropriate boundary.
- [ ] Invalid input and expected business failures produce clear, consistent errors; unexpected failures are not silently hidden.
- [ ] Authorization and ownership checks are preserved for protected backend operations.
- [ ] Frontend error and empty states do not present failures as successful results or discard user input unnecessarily.
- [ ] Files, identifiers, pagination, and other constrained values are checked against the relevant project rules.

## Suggested review outcome

Before approving, verify that blocking correctness, validation, authorization, or data-integrity issues are resolved; relevant checks pass or have clearly documented limitations; and directly affected documentation is current. Record unresolved risks explicitly rather than treating an unrun check as passing.

## Score summary

| Section | Maximum |
| --- | ---: |
| A. Code formatting and practices | 15 |
| B. Meaningful system contribution | 25 |
| C. Understanding, testing, modification, and reliability | 60 |
| **Total** | **100** |

Use individual comments and feedback to explain deductions and give the author actionable next steps.
