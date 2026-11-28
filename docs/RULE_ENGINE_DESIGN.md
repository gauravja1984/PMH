# Rule engine design — planned Phase 2

No business rules engine is implemented in Phase 0.
Domain evaluator accepts a typed immutable condition/action AST, fact snapshot,
effective business date, pinned rule versions and authorization context.
It returns typed decisions, conflicts and explanation evidence without Spring/JPA/HTTP imports.

Conditions: IF/AND/OR/NOT with allowlisted fields/operators and typed constants.
Bound expression depth, node count, input length and evaluation time. No SpEL execution,
JavaScript, reflection, class loading or user-provided executable scripts.

Hierarchy: enterprise -> business line -> product/facility type -> borrower -> facility.
Specificity alone is not permission to override; record explicit override authority.
Conflicting contractual requirements yield a conflict requiring review, not last-write-wins.

Governance: Draft -> Under Review -> Validated -> Simulated -> Pending Approval ->
Approved -> Published -> Active -> Superseded/Retired. Transitions are controlled and audited.
Published versions are immutable. Maker cannot approve own change.
Simulation is read-only and reports affected parties/facilities, obligations, calculated due
dates, conflicts, potentially overdue items and planned workflow/notification effects.
Activate material changes only after approval. Execution pins rule/formula/threshold version,
fact snapshot, calendar version, input hashes, outcomes and correlation ID.
