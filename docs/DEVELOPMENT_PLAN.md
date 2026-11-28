# Permanent development roadmap

## Phase 0 — Architecture and foundation
- **Objectives:** Establish an auditable enterprise platform, not a business dashboard.
- **Functional scope:** Working platform shell, live health, documentation, identity boundary.
- **Technical scope:** Angular standalone/Material/SCSS/lazy routes; Java 21/Spring/Maven;
  PostgreSQL/Flyway; versioned OpenAPI; environment profiles; Docker recipes; CI.
- **Dependencies:** Java, Node, PostgreSQL; Docker-capable external runner; future enterprise IdP.
- **Database:** Platform migration baseline, audit/outbox infrastructure; migration history.
- **API:** Health, platform status, context, documentation and secured validation diagnostics.
- **Frontend:** Foundation overview, architecture, documentation, security and roadmap; explicit unavailable states.
- **Backend:** Security filter chain, records/validation, centralized problems, correlation, health/metrics, persistence boundary.
- **Testing:** Angular unit/service/router checks, Maven compile/package/JUnit/Mockito/security/ArchUnit,
  actual PostgreSQL migration/constraints, contract smoke, Docker build/Compose outside this runtime.
- **Acceptance:** No false success indicators; unauthenticated protected requests rejected; DDL versioned;
  health uses real dependency state; all local tests pass and evidence recorded.
- **Exit:** External Docker verification and enterprise OIDC integration gates closed or formally accepted
  as explicit deferrals. Business modules MUST NOT start while foundation gate is open.

## Phase 1 — Core master data
- **Objectives / functional scope:** Users/roles, business lines, portfolios, relationships, borrowers,
  guarantors, multiple facilities, ownership and Relationship 360.
- **Technical scope:** Context-scoped services, optimistic locking, audit and row-scope policy.
- **Dependencies:** Verified Phase 0 and approved entity/authorization design.
- **Database:** Normalized master-data tables, indexes, scope joins, effective-dated facility history.
- **API:** Paged/filtered `/api/v1/relationships`, borrowers, facilities, assignments and authorized detail operations.
- **Frontend:** Master-data forms/search/detail/360 with accessible validation.
- **Backend:** Transactional CRUD excluding physical deletion; data-scope checks on every query.
- **Tests:** Create Mid-Market relationship/borrower/multiple facilities; rejection, conflicts, authorization,
  FK/unique/date constraints and historical amendment retention.
- **Acceptance / exit:** All implemented APIs documented and tested; no cross-portfolio leakage; full create/edit/read integration passes.

## Phase 2 — Configuration Studio
- **Objectives / scope:** Rule versioning, typed nested conditions, hierarchy, conflicts, authorized overrides,
  simulation and maker-checker publishing.
- **Technical:** Framework-free evaluator, immutable published versions, constrained expressions.
- **Dependencies:** Phase 1 scopes/data; governance approved.
- **Database:** rule_master/version/condition/action/scope/parameter/schedule/execution/result/approval.
- **API / frontend:** Rules CRUD, validation/simulate/publish; Studio builder, comparison and approval UI.
- **Backend:** Typed evaluation, version-pinned execution and impact previews.
- **Tests:** IF/AND/OR/NOT boundaries, conflicts, self-approval rejection, concurrent publish, historical preservation.
- **Acceptance / exit:** No arbitrary scripting or silent conflicts; simulations reconcile with execution; all tests pass.

## Phase 3 — Document monitoring
- **Objectives / scope:** Configurable templates, scheduling, recurring obligations, submission/review and expiry.
- **Technical:** Calendar/business-day engine and storage/DMS port.
- **Dependencies:** Phase 2 published rules; approved document storage.
- **Database:** document_type/template/rule/obligation/instance/version/review/requirement_link.
- **API / frontend:** Document inventory/detail, obligations/calendar, submission/review and rule actions.
- **Backend:** Idempotent generation, versioning and evidence access control; receipt never equals acceptance.
- **Tests:** Holidays/leap years/fiscal anchors, retries, duplicate generation, secure attachment access, rejection/review lifecycle.
- **Acceptance / exit:** Recurrence and independent review verified; stored bytes excluded from relational rows; tests pass.

## Phase 4 — Covenant management
- **Objectives / scope:** Dictionary, versioned formulae, thresholds, testing, waiver/amendment governance.
- **Technical:** Deterministic decimal arithmetic, typed AST, no Java hardcoded financial formulae.
- **Dependencies:** Phase 2 engine; financial data contracts.
- **Database:** All covenant_* entities, financial_variable, inputs, results and history.
- **API / frontend:** Covenant inventory/configuration/formula/testing/waiver screens and APIs.
- **Backend:** Version-pinned tests retaining inputs, formula, threshold, period and reviewer.
- **Tests:** DSCR configurable example, missing values, zero division, TTM, rounding, threshold periods, waiver preservation.
- **Acceptance / exit:** Reproducible results and complete evidence; all tests pass.

## Phase 5 — Triggers and exceptions
- **Objectives / scope:** Early warning, investigation, remediation and approved closure/reopening.
- **Technical:** Idempotent event consumers, configurable severity/aging/SLA.
- **Dependencies:** Phases 3–4 events.
- **Database:** trigger_definition/instance, monitoring_exception, remediation_action.
- **API / frontend:** Trigger/exception dashboards/details/create/resolve with permissions.
- **Backend:** Rule-derived actions, assignment and retained history.
- **Tests:** Breach creates exactly one configured trigger/exception; unauthorized closure blocked; reopen keeps history.
- **Acceptance / exit:** End-to-end breach/investigation/remediation verified, no orphaned evidence; tests pass.

## Phase 6 — Workflow and notifications
- **Objectives / scope:** Tasks, assignment/delegation, approvals, SLA and configurable escalation.
- **Technical:** Workflow state machine, delivery retries, outbox publisher and dead-letter handling.
- **Dependencies:** Engine and monitoring event contracts.
- **Database:** monitoring_task, workflow_definition/instance/approval, notification.
- **API / frontend:** My Work, task management and approval inbox.
- **Backend:** Maker-checker, rule-based routing and in-app/email adapters.
- **Tests:** Separation of duties, concurrent approvals, retry/deduplication, escalation timing.
- **Acceptance / exit:** No lost/duplicate consequential actions; notification and approval integration passes.

## Phase 7 — Dashboards and reporting
- **Objectives / scope:** User/portfolio views, 360 enhancements, drill-down, export.
- **Technical:** Authorized aggregates, bounded queries/indexes and consistent snapshots.
- **Dependencies:** Implemented business datasets and scope controls.
- **Database:** Only justified indexes/views; no duplicate truth stores.
- **API / frontend:** Summary/portfolio/overdue APIs and real record drill-down.
- **Backend:** Scoped aggregates and safe export limits.
- **Tests:** Aggregate-to-detail reconciliation, filters, zero-data cases, export leakage and latency budgets.
- **Acceptance / exit:** Every number drills down and reconciles; tests pass.

## Phase 8 — Integration and micro frontend
- **Objectives / scope:** Independent remotes, banking host integration, external APIs and service authentication.
- **Technical:** Native Federation host/remote deployment, shared context schema/versioning, CSP and origin allowlists.
- **Dependencies:** Stable business route contracts and IdP agreement.
- **Database:** Integration/idempotency records if needed; independently approved migration.
- **API / frontend:** Complete OpenAPI, secure deep links, feature route exposure and host shell.
- **Backend:** External adapter ports, webhook authentication and service scopes.
- **Tests:** Real remote loading from separate origin/build, version mismatch, unavailable remote fallback,
  issuer/audience/scope checks and portal context tampering.
- **Acceptance / exit:** Standalone and real portal integration both demonstrated; no primary iframe strategy; tests pass.

## Phase 9 — Enterprise hardening
- **Objectives / scope:** Bank adoption readiness, not merely app availability.
- **Technical:** Threat model, load/security/accessibility checks, monitoring, DR and release controls.
- **Dependencies:** Bank infrastructure/security owners and operating model.
- **Database:** Explain plans, retention policies, approved HA/backup/restore evidence.
- **API / frontend:** Contract/performance hardening, WCAG checks and graceful degradation.
- **Backend:** TLS/vault/telemetry integration, bounded resilience and operational runbooks.
- **Tests:** SAST/SCA/DAST, penetration testing, performance budgets, restore rehearsal, full business E2E matrix.
- **Acceptance / exit:** Bank security sign-off, no unresolved critical risks, agreed RPO/RTO demonstrated.

## Phase 10 — AI and advanced capabilities
- **Objectives / scope:** Classification/extraction, assisted rules, predictive warnings and analytics.
- **Technical:** Human review, model/version evidence, provenance, privacy and controlled evaluation.
- **Dependencies:** Phase 9 controls, approved data/model providers, explicit project authorization.
- **Database:** Reviewed suggestions and evaluation provenance, never silent rewrites of contractual truth.
- **API / frontend:** Suggestion/review workflows; no unapproved autonomous rule publishing.
- **Backend:** Provider abstraction, bounded costs and auditable decisions.
- **Tests:** Domain evaluation sets, hallucination/privacy checks, reviewer overrides and rollback.
- **Acceptance / exit:** Measurable benefit with human governance; no unreviewed contractual decisions.
