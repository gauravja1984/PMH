# Product requirements and scope

PMH is a configuration-driven, obligation-based platform for post-booking commercial
lending monitoring in Mid-Market and EMM. Contractual correctness, retained evidence,
governance and integration take priority over shortcuts.

## Bounded contexts

1. Party and credit master data: relationships, borrowers, guarantors, facilities, collateral.
2. Configuration Studio: typed conditions, hierarchy, authorized overrides, simulation and maker-checker publishing.
3. Document monitoring: rules, recurring obligations, submissions and independent reviews.
4. Covenants: versioned formulae, thresholds, schedules, immutable tests, waivers and amendments.
5. Triggers and exceptions: early warning, investigation, remediation and governed closure.
6. Workflow and notification: ownership, approval matrices, SLA and escalation.
7. Portfolio reporting: authorization-filtered aggregates with drill-down.
8. Platform: identity, data scope, audit, events, persistence, observability and integration.

## Non-negotiable invariants

- Receipt of a document does not fulfill an obligation; acceptance is separate.
- Conflicting contractual rules are surfaced, never silently resolved.
- Published rule changes do not rewrite completed outcomes.
- Waivers preserve original tests and evidence.
- All consequential mutations carry actor, timestamp, correlation and approval provenance.
- Important records are deactivated/superseded, not ordinarily hard-deleted.
- No executable user scripts; constrained, typed expression trees only.
- UUID identifiers; UTC instants; contractual dates are SQL DATE, not inferred UTC midnights.
- Server enforces authorization, business-line and portfolio scope. UI hiding is not authorization.

## This delivery

Only architecture, Angular shell, Spring foundation, PostgreSQL/Flyway, contract,
security boundary, development environment, tests and roadmap. Full login, business
schemas, rules, file uploads, reporting and feature remotes are future phases.
Development displays synthetic identity only when using test fixtures. No real customer data.
