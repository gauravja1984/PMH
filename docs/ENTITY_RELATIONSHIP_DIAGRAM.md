# Entity relationship diagrams

## Implemented infrastructure

```mermaid
erDiagram
  OUTBOX_EVENT ||--o{ CONSUMER_RECEIPT : deduplicates
  OUTBOX_EVENT {
    uuid id PK
    uuid aggregate_id
    varchar aggregate_type
    varchar event_type
    jsonb payload
    integer schema_version
    timestamptz available_at
    varchar status
    bigint version
  }
  CONSUMER_RECEIPT {
    uuid event_id PK,FK
    varchar consumer_name PK
    timestamptz processed_at
  }
  AUDIT_EVENT {
    uuid id PK
    varchar actor
    varchar action
    uuid aggregate_id
    varchar correlation_id
    timestamptz occurred_at
  }
```

Audit uses aggregate identity without a polymorphic FK; history must survive archival.

## Target logical model — NOT yet implemented

```mermaid
erDiagram
  BUSINESS_LINE ||--o{ PORTFOLIO : groups
  PORTFOLIO ||--o{ RELATIONSHIP : contains
  RELATIONSHIP ||--o{ BORROWER : includes
  RELATIONSHIP o|--o{ RELATIONSHIP : parent
  BORROWER ||--o{ RELATED_ENTITY : links
  BORROWER ||--o{ GUARANTOR : supported_by
  BORROWER ||--o{ FACILITY : holds
  FACILITY ||--o{ COLLATERAL : secured_by
  APP_USER ||--o{ USER_ROLE : granted
  ROLE ||--o{ USER_ROLE : defines
  APP_USER ||--o{ USER_ASSIGNMENT : assigned
  PORTFOLIO ||--o{ USER_ASSIGNMENT : scopes
  RULE_MASTER ||--|{ RULE_VERSION : versions
  RULE_VERSION ||--o{ RULE_CONDITION : conditions
  RULE_VERSION ||--o{ RULE_ACTION : actions
  RULE_ACTION ||--o{ RULE_PARAMETER : parameters
  RULE_VERSION ||--o{ RULE_SCOPE : applicability
  RULE_VERSION ||--o{ RULE_SCHEDULE : schedules
  RULE_VERSION ||--o{ RULE_APPROVAL : governed
  RULE_VERSION ||--o{ RULE_EXECUTION : executes
  RULE_EXECUTION ||--o{ RULE_RESULT : produces
  DOCUMENT_TYPE ||--o{ DOCUMENT_TEMPLATE : templates
  DOCUMENT_TEMPLATE ||--o{ DOCUMENT_RULE : governed_by
  RULE_VERSION ||--o{ DOCUMENT_RULE : defines
  DOCUMENT_RULE ||--o{ DOCUMENT_OBLIGATION : generates
  BORROWER ||--o{ DOCUMENT_OBLIGATION : owes
  DOCUMENT_TYPE ||--o{ DOCUMENT_INSTANCE : classifies
  DOCUMENT_INSTANCE ||--|{ DOCUMENT_VERSION : versions
  DOCUMENT_VERSION ||--o{ DOCUMENT_REVIEW : reviewed
  DOCUMENT_OBLIGATION ||--o{ DOCUMENT_REQUIREMENT_LINK : satisfies
  DOCUMENT_INSTANCE ||--o{ DOCUMENT_REQUIREMENT_LINK : evidenced_by
  COVENANT_TYPE ||--o{ COVENANT_TEMPLATE : templates
  COVENANT_TEMPLATE ||--o{ COVENANT_DEFINITION : instances
  BORROWER ||--o{ COVENANT_DEFINITION : bound_by
  COVENANT_DEFINITION ||--o{ COVENANT_RULE : applies
  RULE_VERSION ||--o{ COVENANT_RULE : controls
  COVENANT_DEFINITION ||--|{ COVENANT_FORMULA : versions
  COVENANT_DEFINITION ||--o{ COVENANT_THRESHOLD : thresholds
  COVENANT_DEFINITION ||--o{ COVENANT_TESTING_SCHEDULE : schedules
  COVENANT_DEFINITION ||--o{ COVENANT_TEST : tested
  COVENANT_FORMULA ||--o{ COVENANT_TEST : pins
  COVENANT_THRESHOLD ||--o{ COVENANT_TEST : compares
  COVENANT_TEST ||--o{ COVENANT_INPUT : inputs
  FINANCIAL_VARIABLE ||--o{ COVENANT_INPUT : defines
  COVENANT_TEST ||--o| COVENANT_RESULT : concludes
  COVENANT_TEST ||--o{ COVENANT_WAIVER : preserved_by
  COVENANT_DEFINITION ||--o{ COVENANT_AMENDMENT : amends
  RULE_VERSION ||--o{ TRIGGER_DEFINITION : configures
  TRIGGER_DEFINITION ||--o{ TRIGGER_INSTANCE : detects
  TRIGGER_INSTANCE o|--o{ MONITORING_EXCEPTION : raises
  MONITORING_EXCEPTION ||--o{ REMEDIATION_ACTION : remediates
  WORKFLOW_DEFINITION ||--o{ WORKFLOW_INSTANCE : instantiates
  WORKFLOW_INSTANCE ||--o{ WORKFLOW_APPROVAL : approves
  WORKFLOW_INSTANCE o|--o{ MONITORING_TASK : creates
  WORKFLOW_INSTANCE o|--o{ NOTIFICATION : notifies
  APP_USER ||--o{ NOTIFICATION : receives
```

Optional facility links, reviewer/owner assignments, related-party endpoints and date
constraints are fully specified in DATABASE_DESIGN.md; this overview omits some edges for legibility.
