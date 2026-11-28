# Covenant engine specification — planned Phase 4

No covenant engine is implemented in Phase 0. Financial and non-financial covenant
definitions are configurable and linked to effective-dated borrower/facility agreements.

Formulae use a validated typed arithmetic AST with decimal arithmetic, variables,
parentheses, nested definitions, comparisons, explicit rounding and reporting periods.
Example DSCR `EBITDA / (principal repayment + interest expense)` is a configuration
example, never hardcoded Java financial business logic.
Missing values produce Incomplete, not zero. Zero division is a controlled incomplete/error
result, never infinity. TTM and fiscal-year aggregation specify source-period boundaries.

Thresholds support min/max/range/boolean, period-dependent steps, risk rating and
effective dates. Resolution detects overlapping conflicting contractual thresholds.
Each test pins formula, threshold, calendar/reporting basis, financial input values,
supporting evidence, actual value, comparison, compliance, tester/reviewer and approvals.
Statuses: Compliant, Non-compliant, Potential breach, Pending Review, Incomplete,
Waived, Not Applicable. Waiver decisions are linked historical records, not edits of the original result.
Amendments create new effective versions. Breach events feed configured trigger/exception workflows idempotently.
