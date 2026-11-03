# Skillora AI Module Implementation Plan

**Team CodeX | Project Skillora**

**Planning date:** 21 October 2026

**Delivery target:** 21 April 2027

**Module owner:** M M M Humaidh (245039G)

## 1. Delivery goal and feasibility

Build an **explainable hybrid AI module** that runs locally, covers all documented service categories, and supports the core and extended AI features in the designs.

The agreed delivery includes:

- A guided English assistant that understands requests and asks follow-up questions.
- Service classification, urgency assessment, material suggestions and indicative estimates.
- Professional recommendations and vacancy matching.
- Bid comparison, skill-gap insights, training recommendations and trust/risk signals.
- Local English voice transcription.
- Photo-based category and visible-context suggestions.

**This is viable as a learning project if the algorithms remain modest and their limits remain visible.** Accurate diagnosis from photographs, reliable prices for arbitrary projects, and learned fraud detection require evidence the project does not currently have.

Plan around **10 hours per week**, approximately **260 hours over six months**, ending around **21 April 2027**. Reserve approximately 40 hours for integration problems, coursework interruptions and fixes.

### Operating defaults

| Constraint | Decision |
| --- | --- |
| Spending | No paid APIs, subscriptions, rented GPUs or required cloud hosting. |
| Hardware | Existing laptop: approximately 16 GB RAM, i5-13450HX, RTX 3050 6 GB. CPU execution must remain supported. |
| Deployment | Local execution is the assessed baseline. Online demonstration is optional. |
| Languages | English. Sinhala and Tamil remain later extensions. |
| Conversation | Guided interaction with structured questions and explanations. |
| Estimates | Return a supported range, request clarification, or state that inspection is required. |
| Historical learning | Collect suitable outcomes now; retrain offline later rather than changing models automatically. |

Existing electricity, internet access and hardware are assumed available.

## 2. Architecture and feature implementation

### Shared architecture

Create **one Python service**, under `services/ai/`, using FastAPI, Pydantic, scikit-learn, Sentence Transformers, PyTorch and pytest. Use Python 3.12 and lock dependency versions when implementation begins.

Keep separate internal components for request understanding, conversation, pricing, ranking, media processing and evaluation. Avoid separate microservices for each feature.

The application backend remains responsible for authentication, permissions, database access, bookings and administrative decisions. It sends the AI service only the authorised data needed for each operation. The AI service returns suggestions and explanations.

Use a single service process initially. Load models once, cache catalogue embeddings, and limit media inference concurrency. Multiple server workers can duplicate model memory, so increase them only after measurement. [FastAPI deployment guidance](https://fastapi.tiangolo.com/deployment/concepts/)

### Feature decisions

| Capability | Implementation | Explicit boundary |
| --- | --- | --- |
| **Request classification** | Compare a keyword baseline, TF-IDF plus logistic regression, and frozen MiniLM embeddings plus logistic regression. Select using validation results and runtime measurements. | Ambiguous or unfamiliar requests trigger clarification or manual selection. |
| **Guided assistant** | A conversation state machine tracks confirmed category, job type, location, quantities, urgency and missing information. Questions come from the task catalogue. | No general-purpose language model is required. |
| **Urgency** | Explicit hazard rules and user answers take precedence over a lightweight text classifier. Return reasons for the suggested priority. | This is service prioritisation, with no promise of emergency diagnosis or response. |
| **Materials and equipment** | Retrieve suggestions from confirmed task templates. Distinguish consumables, replacement parts, reusable tools and rentals. | No automatic bill of materials from an unconfirmed problem description. |
| **Cost estimation** | Calculate reference prices and labour ranges using reviewed task assumptions. | Complex or unsupported work returns "inspection required." |
| **Professional ranking** | Apply eligibility filters, then an explainable weighted score using skills, distance, availability, experience, quality and price compatibility. | Return up to ten eligible providers; never manufacture missing candidates. |
| **Vacancy matching** | Reuse skill normalisation, semantic similarity and the ranking framework with vacancy-specific requirements. | Scores explain fit; they do not make hiring decisions. |
| **Bid and tender comparison** | Compare structured scope, relevant skills, duration, budget fit, provider history and warranty terms. Highlight missing information and unusual differences. | No automatic winner or unsupported claim that a quotation is fraudulent. |
| **Career insights** | Compare recorded skills with requirements in the platform's verified opportunities. Recommend missing skills and matching entries from a curated training catalogue. | Describe demand as platform demand, rather than the whole labour market. |
| **Trust/risk support** | Produce reviewable signals for repeated cancellations, duplicate review wording, missing quotation details and unusual comparable prices. | Administrators own investigations, trust-score policy and decisions. |
| **Voice** | Use `faster-whisper` with `base.en`, initially CPU/int8. The user confirms or edits the transcript before analysis. | English recordings of at most 30 seconds initially. |
| **Photos** | Use CLIP ViT-B/32 to compare a photo against curated descriptions of visible service contexts. Present a small set of tentative hints. | No hidden-damage diagnosis, dimension measurement or price calculation from images. |

TF-IDF classifiers provide a useful inexpensive baseline. MiniLM provides sentence embeddings suitable for semantic similarity; Skillora still needs its own domain evaluation. [Scikit-learn classification example](https://scikit-learn.org/stable/auto_examples/text/plot_document_classification_20newsgroups.html), [MiniLM model card](https://huggingface.co/sentence-transformers/all-MiniLM-L6-v2)

Local speech recognition and image/text comparison avoid per-request API charges. Their usefulness on local accents and service photographs must be demonstrated rather than assumed. [Faster-whisper documentation](https://github.com/SYSTRAN/faster-whisper), [CLIP repository and model guidance](https://github.com/openai/CLIP)

### Catalogue coverage

Use an explicit initial taxonomy covering plumbing, electrical work, masonry, painting, carpentry, interior design, cleaning, moving, mobile repair, computer repair, maintenance, babysitting, security, home cooking, catering and event organisation.

Treat AC servicing as a maintenance specialisation. Treat construction and renovation requests as potentially involving several categories.

Classification and matching cover the full taxonomy. **Priced task coverage is narrower:** start with six bounded templates and grow to approximately twelve validated templates. Other requests still receive category guidance, relevant questions and professional recommendations.

### Ranking defaults

Use versioned scoring configurations rather than opaque "AI percentages."

For professional recommendations, start with:

- Skills and service relevance: 40%.
- Location: 15%.
- Availability: 15%.
- Quality: 15%.
- Price compatibility: 10%.
- Experience: 5%.

Quality combines ratings, completion history and the administrator-provided trust score within one capped contribution. This prevents overlapping reliability indicators from dominating the ranking.

Exclude ineligible, suspended or unverified providers before scoring. Use neutral treatment for missing optional information and new-provider history. Recheck booking eligibility in the application backend.

Vacancy and bid scoring reuse the same framework with separately versioned weights. Tune configurations against reviewed scenarios, then freeze them for final evaluation. A match score must not be described as a probability of success.

## 3. Data, estimates and integration contracts

### Build a small, traceable dataset

The main investment is **domain data and evaluation**, rather than model training.

| Asset | Initial delivery target |
| --- | --- |
| Request examples | Approximately 80 examples per category, plus 160 ambiguous or unrelated examples: around 1,440 total. |
| Task knowledge | Common request descriptions, clarification questions, required skills, material suggestions and inspection conditions. |
| Pricing templates | Six initially, growing to approximately twelve. |
| Ranking fixtures | Around 150 fictional provider profiles, 50 vacancies and reviewed matching scenarios. |
| Speech evaluation | Approximately 60 consented recordings from at least five speakers, including local accents and background noise. |
| Photo evaluation | Approximately 160 owned or appropriately licensed photographs, including irrelevant and ambiguous images. |
| Training catalogue | Curated courses or resources mapped to canonical skills, with source links and review dates. |

Start with roughly 300 request examples for the first baseline and expand throughout development.

Record whether examples are manually written, contributed, paraphrased or synthetic. Keep paraphrases of the same underlying scenario in the same dataset partition. Fit text preprocessing only on training data. Use validation data for model selection and retain an untouched final test set. [Scikit-learn guidance on data leakage](https://scikit-learn.org/stable/common_pitfalls.html)

Synthetic providers and jobs are appropriate for integration and controlled experiments. Results on those fixtures demonstrate behaviour, not effectiveness in a real marketplace.

### Make cost estimation defensible

Use this calculation:

**Estimate range = materials + labour + applicable rentals + explicitly included additional charges**

Where:

- Materials use confirmed quantities multiplied by normalised unit-price ranges.
- Labour uses a configured hourly rate multiplied by a task-specific person-hour range.
- Multiple workers increase person-hours.
- Reusable tool purchase prices are excluded unless purchase is explicitly part of the job.
- Transport, call-out charges, delivery and taxes are included only when known; otherwise list them as exclusions.

**Do not ask a model to invent labour hours.** Let it identify a likely task; use catalogue rules and follow-up answers to select the duration range.

Each priced template must contain:

- Supported task and exclusions.
- Required answers and quantity assumptions.
- Minimum/maximum person-hours and the basis for them.
- Materials, units and quantity rules.
- Source prices, hourly rate, currency and review status.
- Conditions that require inspection.

For supplier prices:

1. Collect a small set of online listings manually first.
2. Record URL, supplier, product variant, pack size, unit, currency and observation date.
3. Compare compatible products rather than mixing different sizes or specifications.
4. Review active reference prices monthly.
5. Suppress a full estimate when essential prices or duration assumptions are missing or stale.

Automated collection is a later convenience, limited to sources whose access conditions permit it. Runtime estimates must use stored reference data rather than depending on a live website scrape.

Request professional review of duration assumptions and sample estimates early. If that review cannot be obtained, label the relevant assumptions as team-defined and report the estimates as prototype reference calculations.

### Backend and UI contracts

Expose versioned internal operations for:

| Operation | Main result |
| --- | --- |
| `POST /v1/requests/analyse` | Category candidates, urgency suggestion, missing information and next question. |
| `POST /v1/estimates` | Itemized range, assumptions, exclusions, sources, or inspection requirement. |
| `POST /v1/recommendations/professionals` | Eligible ranked providers with factor explanations. |
| `POST /v1/recommendations/opportunities` | Ranked opportunities and unmet requirements. |
| `POST /v1/bids/analyse` | Comparison factors, information gaps and advisory ranking. |
| `POST /v1/career/insights` | Skill gaps, supporting opportunity counts and training suggestions. |
| `POST /v1/trust/signals` | Reviewable signals with supporting evidence. |
| Media operations | Confirmable transcript or tentative photo hints. |
| Health/readiness operations | Service and model availability. |

Responses carry a request identifier, result status and the relevant model, catalogue and scoring versions. Distinguish classification confidence from ranking scores and image similarity.

The backend stores conversation state and confirmed requests. A customer confirmation always takes precedence over an inferred category. Conflicting text, photo or transcript information prompts clarification.

The AI module's UI deliverables are the assistant, transcript/photo confirmation, estimate breakdown and recommendation explanations. Company, professional and admin teammates integrate the corresponding results into their own workflows using shared fixtures and contracts.

### Future learning

Store the distinction between estimated, quoted, accepted and actual cost, together with task scope, materials, duration and later scope changes.

Retraining remains a reviewed offline process: export appropriate records, clean and label them, compare a candidate model with the existing baseline, and deploy only after evaluation. Historical records alone do not automatically make a better model.

## 4. Delivery sequence and workload control

Use six independently testable work packages. Each ends with a demonstration, evaluation results and a code review.

| Weeks | Deliverable | Review evidence |
| --- | --- | --- |
| **1-4** | Taxonomy, API contracts, initial dataset, typed assistant, classifier baseline and six pricing templates. | One complete request-to-estimate flow, manual fallback and initial confusion matrix. |
| **5-8** | Full-category text coverage, professional ranking and vacancy matching. | Eligible Top-10 results, explanations, no-match behaviour and first backend integration. |
| **9-12** | Voice transcription and photo hints integrated into the assistant. | Confirm/edit flows, local media benchmarks and graceful failure demonstrations. |
| **13-16** | Bid/tender comparison, career/training insights and trust/risk signals. | At least one complete reviewed scenario for every extended feature. |
| **17-20** | Expanded datasets, pricing review, model comparison and full application integration. | Reproducible evaluation report and end-to-end demonstrations across portals. |
| **21-22** | Feature freeze, performance work, regression tests and documentation. | Release candidate runnable from a clean environment. |
| **23-26** | Contingency, evaluation preparation and fixes. | Final reproducible demonstration and honest limitations report. |

**Control scope through depth.** Preserve the agreed feature coverage while limiting priced templates, photographic contexts and optional interface polish. Avoid spending the contingency on extra models.

Do not introduce a vector database, autonomous agents, a general chatbot, custom foundation-model training or live automatic retraining during these six months.

## 5. Acceptance, risks and completion criteria

Treat numerical ML thresholds as **targets to test**, not promised results.

| Area | Acceptance evidence |
| --- | --- |
| Classification | Target macro-F1 >=0.85 on supported categories; report each category's performance and confusion matrix. |
| Confidence handling | Measure precision and coverage of accepted predictions; uncertain cases request clarification. Do not interpret raw model scores as calibrated confidence without checking them. |
| Urgency | All agreed explicit hazard scenarios trigger the intended escalation; include negated, historical and hypothetical hazard wording. |
| Estimates | Every displayed total is reproducible from its recorded inputs. Missing essential assumptions prevent a complete estimate. |
| Price validity | Compare against independent quotations where available. Without those, claim arithmetic/reference validation rather than real-world pricing accuracy. |
| Ranking | Zero eligibility violations in tests. Target NDCG@10 >=0.80 on independently reviewed fixtures and compare with simpler baselines. |
| Voice | Target <=20% word error rate on clean local English recordings; report noisy-audio results separately. Confirmation is always available. |
| Photos | Target >=85% precision for displayed hints on supported visual contexts; report how often the system abstains. |
| Extended features | Fixture-based evidence for bid comparisons, skill differences, training retrieval and reviewable risk signals. |
| Performance | Target warm text analysis plus ranking within five seconds on the laptop. Report media latency separately. |
| Reproducibility | A fresh setup can load pinned model versions and run the evaluation and demo using downloaded local assets. |

Include explicit regression scenarios for:

- Unknown, vague and multi-service requests.
- Fewer than ten eligible professionals, no matches and new providers.
- Incorrect product units, stale prices, multiple workers and excluded charges.
- Irrelevant photographs, conflicting photo/text hints, silence and noisy recordings.
- Missing models, service timeouts and backend unavailability.
- Insufficient opportunity data for demand claims or comparable bids for price-outlier claims.

Keep media processing optional within each request. Failures return the user to typed input without losing their work. Validate uploads, process file bytes rather than arbitrary URLs, and remove temporary media after processing.

Log versions, latency, fallback use, user corrections and failures. Keep personal media and sensitive request content out of routine service logs.

**Final handover:** working AI service and UI integration, dataset provenance, model comparisons, scoring configurations, reference-price catalogue, automated tests, evaluation report, local run instructions and a documented demonstration script.

The final result should demonstrate **complete feature breadth with measured, bounded behaviour**. Its strongest learning outcome will be showing where ML helps, where explicit knowledge is more dependable, and how the system responds when evidence is insufficient.
