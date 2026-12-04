# Skillora AI Module Implementation Plan

**Team CodeX | Project Skillora**

**Original planning date:** 21 October 2026

**Scope revision:** 1 December 2026

**Project delivery target:** 21 April 2027

**Ownership revision:** 2 December 2026

**Feature owners:** Sundhoos - professional recommendations (6); Humaidh - vacancy matching (7); Zaara - skill-gap insights (10) and training recommendations (11).

The [revised work distribution](Revised%20Work%20Distribution%20-%20Team%20CodeX_Project%20Skillora.pdf) defines the complete team allocation and replaces the earlier module ownership without changing this four-feature scope.

## 1. Revised scope

Reduce the module to four features: simplified professional recommendations, vacancy matching, skill-gap insights and training recommendations. The reduction addresses development time and integration effort. This revision supersedes the broader AI plan of 21 October 2026.

| Original feature number | Retained feature | Delivery approach |
| --- | --- | --- |
| 6 | Professional recommendations | Filter verified professionals by the customer's selected service category and area, optionally filter availability, and sort by rating and review count. |
| 7 | Vacancy matching | Match professional profiles with verified-company vacancies using recorded skills and job requirements, with explanations. |
| 10 | Skill-gap insights | Compare a professional's recorded skills with those required by a selected vacancy and show missing skills. |
| 11 | Training recommendations | Retrieve relevant resources from a curated catalogue for the identified skill gaps. |

Professional recommendations use ordinary database filtering and sorting. Vacancy matching is the main model-based component. Skill-gap analysis and training recommendations reuse structured skills and explicit mappings; they do not need separate trained models.

### Removed from the delivery scope

The following features are removed, rather than scheduled for a later phase of this implementation:

- 1: Automatic service classification from customer descriptions.
- 2: Guided AI assistant or chatbot.
- 3: Automatic urgency assessment.
- 4: Material and equipment suggestions.
- 5: Budget and labour-duration estimation.
- 8: AI-assisted freelance bid comparison.
- 9: AI-assisted B2B tender comparison.
- 12: AI-generated trust and risk signals.
- 13: Voice transcription.
- 14: Photo interpretation and category hints.

Customers select service categories themselves and submit requests through ordinary forms. Existing plans for bookings, quotations, reviews, profile verification, photo evidence and human administration remain separate platform responsibilities. Removing AI analysis does not remove ordinary uploads or manual decisions.

Historical-price learning, autonomous retraining and Sinhala/Tamil AI support are outside this implementation. No supplier-price dataset, request-classification dataset, speech corpus or image dataset is required.

### Constraints and planning assumptions

- No required paid APIs, subscriptions, cloud hosting or rented GPUs.
- Local execution on existing hardware, with CPU support; an online demo is optional.
- English vacancy descriptions and resource metadata initially.
- Continue supporting the platform's service categories through manually selected category and skill identifiers; do not train a category classifier.
- Preserve the project deadline of 21 April 2027. The AI schedule below is relative to starting the revised work, not a restart of the original six-month project.
- Plan approximately twelve focused weeks at 8-12 hours per week: roughly 96-144 hours including integration and review. This is a planning estimate, not a guaranteed percentage saving.

## 2. Architecture and retained features

### Shared architecture and ownership

Implement professional filtering in the Java/Spring Boot application backend using PostgreSQL and Spring Data JPA. It must work independently of the Python service.

Use one Python 3.12 service in `services/ai/`, with FastAPI and Pydantic, for vacancy matching and the career/resource operations. Use Sentence Transformers with the frozen `sentence-transformers/all-MiniLM-L6-v2` model for the semantic matching experiment, PyTorch for inference, and pytest for verification. No model fine-tuning or separate classifier training is required for the baseline. Pin dependency versions and the model revision during implementation.

The backend owns authentication, roles, company verification, professional records, vacancies, resource administration and persistent storage. It supplies authorised data to the Python service through internal APIs. Do not expose the Python service directly to public clients or duplicate the application database inside it.

Load the embedding model once and cache embeddings for unchanged profile and vacancy text. A vector database and additional worker services are unnecessary for the prototype dataset. MiniLM is an existing sentence embedding model; its suitability for this domain must be evaluated on the project's matching scenarios. [MiniLM model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)

### 6. Simplified professional recommendations

1. Require the customer to select a service category and an area from the platform's catalogue.
2. Include only active, verified professionals who offer the selected category and list that area among their service areas.
3. Apply an availability filter only when the customer requests a date/time. A professional whose availability cannot be confirmed must not be labelled available.
4. Sort rated professionals by average rating descending, then review count descending. Place unrated professionals after rated professionals and label them as unrated. Use professional ID as the final stable tie-breaker.
5. Return up to ten results, including skills, rating, review count and service areas. Return an empty state when there are no matches; never pad the list or silently expand the area.

Use ratings from the platform's eligible completed-service reviews. Booking confirmation must recheck availability in the normal booking workflow.

Do not calculate a weighted recommendation score, infer customer requirements from text, estimate prices, use a predictive trust score or train a recommendation model. Explain results as matching the selected category and area, rather than displaying an AI-fit percentage.

### 7. Vacancy matching

- Use professional skills, qualifications, experience and profile text alongside vacancy title, required/preferred skills, qualifications and description.
- Consider only published, open vacancies from active, verified companies. Apply explicit non-negotiable eligibility requirements before ranking; missing evidence must not be treated as a verified qualification.
- Establish canonical required-skill coverage as the baseline. Compare it with semantic matching using the frozen MiniLM embeddings on the same reviewed scenarios. Adopt the semantic approach only if it improves validation relevance within the local latency target; otherwise keep the baseline and document the experiment.
- Show matched skills, unmet requirements and any missing information with each recommendation. Match scores are advisory similarity or relevance scores, not probabilities of being hired.
- Support both professionals browsing relevant vacancies and companies reviewing suitable professional profiles using the same pairwise matching logic. Users make application and hiring decisions.
- If the embedding model is missing or unavailable, use the structured skill-overlap baseline and identify the fallback in the response.

### 10. Skill-gap insights

Compare canonical skills recorded on the professional profile with those required by a selected vacancy. Return matched and missing skills, distinguishing required from preferred skills. Use explicit skill identifiers and reviewed aliases rather than trying to diagnose competence from prose.

Describe a missing skill as absent from the recorded profile, not proof that the person lacks the ability. Keep certificate verification separate from skill matching. If the vacancy does not specify skills, return insufficient information instead of fabricating requirements.

### 11. Training recommendations

Map the missing skill identifiers to active entries in a curated resource catalogue. Each entry records title, provider, URL, covered skills, language, level, cost label and last-reviewed date.

Prioritise free English resources relevant to the missing required skills, then preferred skills. Return the matched skill names and the reason for each recommendation. A paid resource may only appear with a visible cost label; there is no required paid training or paid content API.

Resource titles, providers and URLs must come from stored catalogue records. Do not generate course links, scrape resources during a request or suggest that completing a resource automatically grants a verified qualification. When there is no suitable resource, show that state explicitly.

## 3. Data, interfaces and integration

### Small shared datasets

| Asset | Initial target and purpose |
| --- | --- |
| Skills catalogue | Canonical skills and reviewed aliases covering the available service categories, shared with profile and vacancy forms. |
| Professional fixtures | Approximately 100 fictional profiles with category, service area, rating, review count, availability, skills and qualifications. |
| Vacancy fixtures | Approximately 50 fictional vacancies, including closed posts, unverified publishers and incomplete requirements. |
| Training resources | Approximately 30-50 reviewed catalogue entries, prioritising free English resources. |
| Matching evaluation | Approximately 30 reviewed matching scenarios with relevance-labelled candidates, separated into validation and final-test sets. |
| Rule-based cases | Expected outputs for filters, sorting, skill differences, resource retrieval and missing-data behaviour. |

Fictional fixtures support development and controlled evaluation; results on them do not establish effectiveness in a live marketplace. Keep validation and final-test scenarios separate, including closely related profile/vacancy variants. This plan does not require historical customer activity or large manually labelled request datasets.

### Proposed interfaces

These are new interface names to agree with the relevant module owners before implementation; there are no existing application APIs to migrate.

| Operation | Owner and result |
| --- | --- |
| `GET /api/v1/professionals/recommendations` | Application backend. Accept category, area and optional availability filters; return up to ten professionals in the defined order. |
| `POST /v1/recommendations/opportunities` | Internal Python service. Match a professional with authorised vacancy candidates and return relevance explanations. |
| `POST /v1/recommendations/candidates` | Internal Python service. Match a vacancy with authorised professional candidates using the same pairwise logic. |
| `POST /v1/career/insights` | Internal Python service. Compare a professional with a selected vacancy and return matched/missing skill identifiers. |
| `POST /v1/training/recommendations` | Internal Python service. Retrieve resources for the supplied skill gaps from authorised catalogue records. |
| `GET /health` and `GET /ready` | Internal Python service. Report service readiness and whether semantic matching or its structured fallback is available. |

The application backend proxies and authorises all career and matching operations. Responses include request identifiers, explanations, data/catalogue versions and matching method/model version where applicable. Empty results, invalid catalogue identifiers and unavailable optional data must have explicit outcomes.

No assistant, estimation, bid-analysis, trust-signal, speech or image-analysis endpoints are part of this revision.

### Frontend and teammate boundaries

- Sundhoos owns profiles, ratings, professional discovery, vacancies and applications, including retained feature 6. He supplies those records for matching and career support.
- Rasheeth owns the authoritative availability and booking interfaces consumed by discovery and workforce/project workflows.
- Humaidh owns retained feature 7, matching explanations/evaluation/fallback, shared access control and the Python service runtime. Other feature owners implement and test their own operations within the agreed service/API structure.
- Zaara owns shared categories/skills/resource catalogues, professional/company verification, retained features 10 and 11, and their UI/API/data flows. Qualification decisions remain separate from matching.
- Ashfak owns workforce/project records, after-service case workflows and loyalty, including transitions performed through administrator screens.

Use shared fixtures while other modules are under development. Ordinary service forms, profile viewing and professional search must remain usable if semantic matching is unavailable.

## 4. Revised delivery sequence

| Weeks from revised implementation start | Deliverable | Completion evidence |
| --- | --- | --- |
| 1-2 | Skills catalogue, shared fixtures and API contracts | Profiles, vacancies and resources use consistent identifiers; module owners can exercise example requests and responses. |
| 3-4 | Simplified professional recommendations | Category/area filters, optional availability, rating/review-count ordering, unrated profiles and no-match behaviour work through the customer UI. |
| 5-7 | Vacancy matching | Skill-overlap baseline, frozen-model comparison, explanations, fallback and both professional/company views. |
| 8-9 | Skill gaps and training recommendations | Exact skill differences and relevant stored resources work together for a selected vacancy. |
| 10-12 | Integration, evaluation and handover | Regression checks, reviewed final-test results, local runtime measurements, code review, documentation and contingency fixes. |

The schedule replaces the former 26-week AI work breakdown. Align its demonstrations with actual interim evaluations and preserve additional time before the overall project deadline for team integration. Do not use freed time to restore the removed features without a new scope decision.

## 5. Acceptance and completion criteria

| Area | Required evidence |
| --- | --- |
| Professional search | Exact category/area eligibility, active verification checks, optional availability filtering and deterministic rating/review-count ordering. No dependency on Python inference. |
| Vacancy matching | Zero publisher/eligibility violations in the test cases. Compare baseline and semantic relevance; target NDCG@10 >=0.80 on reviewed final-test fixtures, with dataset limitations reported. |
| Skill gaps | Exact expected matched/missing sets for canonical IDs and supported aliases; required and preferred skills remain distinct. |
| Training | Every suggested resource covers at least one requested missing skill and comes from an active stored record. No invented links or unsupported qualification claims. |
| Performance | Target ordinary professional search within the platform's 2-3 second response goal and warm vacancy matching within five seconds on the development laptop. Measure rather than assume both targets. |
| Resilience | Model failure falls back to structured vacancy matching. Empty profiles, vacancies and resource catalogues have useful empty states. |
| Reproducibility | A fresh local setup can run fixtures, automated checks and the evaluation using pinned dependencies and downloaded model assets. |

Test category/area mismatches, suspended/unverified professionals, equal ratings with different review counts, unrated profiles, unavailable or unknown time slots, fewer than ten results and no matches. For matching and career features, test closed/unverified vacancies, missing qualifications, skill aliases, empty requirements, no gaps, missing resources and model failure.

Use pytest for Python rules and matching checks, plus backend checks for professional filtering and ordering. Retain human-reviewed relevance evaluation for vacancy matching; deterministic sort correctness does not need an ML accuracy score.

Log method/version, latency, fallback use and failures without copying sensitive profile text into routine logs. Store any later matching feedback through the backend; automatic retraining is not required.

**Final handover:** four working feature flows, shared catalogue and fixtures, backend/Python API contracts, matching comparison report, automated checks, local run instructions and a demonstration script. The original proposal, SRS, UML diagrams and UI mockups remain historical references and require separate formal updates where they describe removed AI features.
