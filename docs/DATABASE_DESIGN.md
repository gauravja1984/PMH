# Database architecture and data dictionary

## Physical scope in Phase 0

PostgreSQL, schema `pmh`, Flyway `V1__platform_foundation.sql`. Only infrastructure
tables below are created. The rest of this document is a **logical design**, not implemented business modules.
No synthetic customer records are inserted. Flyway maintains its own schema-history table.

| Table | Column definitions / constraints | Purpose and indexes |
|---|---|---|
| audit_event | id UUID PK; actor VARCHAR(128) NOT NULL/nonblank; action VARCHAR(100) NOT NULL; aggregate_type VARCHAR(100) NOT NULL; aggregate_id UUID NOT NULL; correlation_id VARCHAR(64) NOT NULL; occurred_at TIMESTAMPTZ NOT NULL/default now; source_system VARCHAR(80) NOT NULL; change_summary TEXT nullable | Immutable-by-policy evidence; aggregate/time and correlation indexes. No update/delete API. Database append-only grants/WORM are a production gate. |
| outbox_event | id UUID PK; aggregate_id UUID NOT NULL; aggregate_type VARCHAR(100) NOT NULL; event_type VARCHAR(150) NOT NULL; schema_version INTEGER NOT NULL/default 1/>0; payload JSONB NOT NULL; correlation_id VARCHAR(64) NOT NULL; created_by/updated_by VARCHAR(128) NOT NULL; created_at/updated_at TIMESTAMPTZ NOT NULL/default now; available_at TIMESTAMPTZ NOT NULL/default now; published_at TIMESTAMPTZ nullable; attempts INTEGER NOT NULL/default 0/>=0; status VARCHAR(16) NOT NULL/default PENDING, constrained PENDING/PUBLISHED/DEAD_LETTER; version BIGINT NOT NULL/default 0/>=0 | Event payload is integration JSON, not a generic business entity. Published iff published_at non-null. Partial pending available/time index. Publisher/consumer workers not implemented. |
| consumer_receipt | event_id UUID NOT NULL FK outbox_event(id) ON DELETE RESTRICT; consumer_name VARCHAR(100) NOT NULL/nonblank; processed_at TIMESTAMPTZ NOT NULL/default now; composite PK(event_id,consumer_name) | Consumer deduplication. In external broker adapters incoming event identity will have a separate inbox, not a false FK to the sender's database. |

## Common future column contracts

Unless explicitly append-only: `id UUID PK`, `created_by VARCHAR(128) NOT NULL`,
`created_at TIMESTAMPTZ NOT NULL`, `updated_by VARCHAR(128) NOT NULL`,
`updated_at TIMESTAMPTZ NOT NULL`, `version BIGINT NOT NULL DEFAULT 0 CHECK(version>=0)`.
Actors are OIDC issuer+subject references, not secrets; resolve display names separately.
Append-only facts use `recorded_by` and `recorded_at` and are never overwritten.
Configuration adds `effective_from DATE NOT NULL`, `effective_to DATE NULL`,
`CHECK(effective_to IS NULL OR effective_to>=effective_from)`. No overlapping active
versions at the same scope: enforce with transactions/locking and appropriate database constraints in that phase.
Dates are contractual business dates; timestamps are UTC instants. Calendar/timezone references
are explicit schedule settings. Currency is ISO 4217 CHAR(3), amounts NUMERIC(19,4);
financial inputs/results NUMERIC(24,10), never binary floating point. Business enums use
lookup FKs or check constraints, not unconstrained free text.

In the dictionary below, `*` means required; `?` means nullable; identifiers named
`*_id` are UUID FK to the named entity unless explicitly stated. Unique constraints
and lookup indexes are implemented along with each phase's migrations, not before.

## Master-data logical dictionary — Phase 1

| Entity / description | Additional columns and relationships | Constraints / indexes |
|---|---|---|
| business_line / Mid-Market or EMM | code VARCHAR(32)*, name VARCHAR(100)*, active BOOLEAN* | unique code |
| portfolio / access boundary | business_line_id*, code VARCHAR(40)*, name VARCHAR(160)*, region VARCHAR(80)* | unique(business_line_id,code); FK index |
| relationship / credit grouping | portfolio_id*, external_reference VARCHAR(80)*, name VARCHAR(200)*, status VARCHAR(24)*, risk_rating VARCHAR(24)*, parent_relationship_id? self-FK | unique external_reference; portfolio/status index; no parent cycle in service |
| borrower / legal obligor | relationship_id*, customer_identifier VARCHAR(80)*, legal_name VARCHAR(240)*, registration_number VARCHAR(80)?, legal_entity_type VARCHAR(40)*, country CHAR(2)*, jurisdiction VARCHAR(100)*, industry VARCHAR(80)*, fiscal_year_end_month SMALLINT*, fiscal_year_end_day SMALLINT*, risk_rating VARCHAR(24)*, status VARCHAR(24)* | unique customer_identifier; valid fiscal anchor; relationship/status index |
| related_entity / party link | borrower_id*, related_borrower_id*, relationship_type VARCHAR(40)*, effective dates | unique directional pair/type/from; prohibit self-link |
| guarantor / guarantee party | borrower_id*, guarantor_borrower_id*, guarantee_reference VARCHAR(80)*, limit_amount NUMERIC(19,4)?, currency CHAR(3)? | unique guarantee_reference; party FK indexes |
| facility / booked credit | borrower_id*, business_line_id*, facility_reference VARCHAR(80)*, loan_account_number VARCHAR(80)*, product_type VARCHAR(40)*, facility_type VARCHAR(40)*, approved_amount NUMERIC(19,4)*, outstanding_amount NUMERIC(19,4)*, currency CHAR(3)*, effective_date DATE*, maturity_date DATE*, renewal_date DATE?, interest_type VARCHAR(24)*, status VARCHAR(24)*, booking_reference VARCHAR(100)* | unique facility_reference/loan_account_number; nonnegative amounts; maturity>=effective; borrower/status and maturity indexes; amendments in append-only facility_revision extension |
| collateral / security item | facility_id*, type VARCHAR(40)*, description VARCHAR(500)*, valuation_amount NUMERIC(19,4)?, valuation_date DATE?, currency CHAR(3)? | facility/type index |
| app_user / externally authenticated user | issuer VARCHAR(300)*, subject VARCHAR(200)*, display_name VARCHAR(160)*, active BOOLEAN* | unique(issuer,subject); no passwords |
| role / role dictionary | code VARCHAR(50)*, description VARCHAR(300)* | unique code; supporting entity for user_role |
| user_role / RBAC mapping | user_id FK app_user*, role_id*, effective dates | unique(user_id,role_id,effective_from) |
| user_assignment / data access and ownership | user_id FK app_user*, portfolio_id*, business_line_id*, assignment_type VARCHAR(32)*, effective dates | scoped unique assignment; user/portfolio indexes; ownership roles RM/PM distinct from data-access grants |

## Rule-engine logical dictionary — Phase 2

| Entity | Columns and FK relationships | Constraints / indexes |
|---|---|---|
| rule_master | code VARCHAR(80)*, category VARCHAR(32)*, name VARCHAR(200)*, description TEXT? | unique code |
| rule_version | rule_master_id*, version_number INTEGER*, status VARCHAR(32)*, effective dates, supersedes_id? self-FK | unique(master,version); >0 version; publication pins immutable version |
| rule_condition | rule_version_id*, parent_condition_id? self-FK, node_type VARCHAR(16)*, field_code VARCHAR(80)?, operator VARCHAR(24)?, typed_value JSONB?, position INTEGER* | parent must share version; ordered tree; max depth/node count in evaluator |
| rule_action | rule_version_id*, action_type VARCHAR(50)*, position INTEGER* | unique(version,position); action parameters normalized in rule_parameter |
| rule_scope | rule_version_id*, scope_level VARCHAR(24)*, business_line_id?, portfolio_id?, borrower_id?, facility_id?, override_authority VARCHAR(80)? | level-matched FK combinations; specificity not silent precedence |
| rule_parameter | rule_action_id*, parameter_name VARCHAR(80)*, value_type VARCHAR(20)*, text_value TEXT?, decimal_value NUMERIC(24,10)?, date_value DATE?, boolean_value BOOLEAN? | unique(action,name); exactly one matching typed value |
| rule_schedule | rule_version_id*, frequency VARCHAR(24)*, date_anchor VARCHAR(40)*, offset_days INTEGER*, day_basis VARCHAR(16)*, calendar_code VARCHAR(40)*, adjustment VARCHAR(24)* | valid frequency/anchor/basis; version FK index |
| rule_execution | rule_version_id*, subject_type VARCHAR(40)*, subject_id UUID*, idempotency_key VARCHAR(160)*, executed_at TIMESTAMPTZ*, correlation_id VARCHAR(64)* | unique idempotency_key; polymorphic identity validated by subject resolver, not a misleading FK |
| rule_result | rule_execution_id*, outcome VARCHAR(32)*, explanation TEXT*, evidence_reference VARCHAR(200)? | append-only; execution index |
| rule_approval | rule_version_id*, maker_subject VARCHAR(200)*, checker_subject VARCHAR(200)*, decision VARCHAR(24)*, decided_at TIMESTAMPTZ* | maker != checker; append-only; version/decision index |

## Document logical dictionary — Phase 3

| Entity | Columns and relationships | Constraints / indexes |
|---|---|---|
| document_type | code VARCHAR(80)*, name VARCHAR(200)*, category VARCHAR(40)*, active BOOLEAN* | unique code |
| document_template | document_type_id*, version_number INTEGER*, name VARCHAR(200)*, effective dates | unique(type,version) |
| document_rule | rule_version_id*, document_template_id*, mandatory BOOLEAN*, review_required BOOLEAN* | unique(rule_version,template) |
| document_obligation | document_rule_id*, borrower_id*, facility_id?, period_start/end DATE*, due_date DATE*, status VARCHAR(40)*, owner_assignment_id FK user_assignment? | unique(rule,borrower,facility,period) with explicit null semantics; due/status and borrower indexes |
| document_instance | document_type_id*, borrower_id*, received_at TIMESTAMPTZ*, status VARCHAR(40)* | borrower/status index; separate from obligation fulfillment |
| document_version | document_instance_id*, version_number INTEGER*, storage_key VARCHAR(500)*, media_type VARCHAR(100)*, size_bytes BIGINT*, sha256 CHAR(64)* | unique(instance,version); size>=0; metadata only, no file bytes |
| document_review | document_version_id*, reviewer_subject VARCHAR(200)*, decision VARCHAR(32)*, reason TEXT?, reviewed_at TIMESTAMPTZ* | append-only; document version/time index; rejection reason required |
| document_requirement_link | document_obligation_id*, document_instance_id*, accepted_review_id FK document_review? | unique(obligation,instance); acceptance must refer to same instance |

## Covenant logical dictionary — Phase 4

| Entity | Columns and relationships | Constraints / indexes |
|---|---|---|
| covenant_type | code VARCHAR(80)*, name VARCHAR(200)*, category VARCHAR(32)* | unique code |
| covenant_template | covenant_type_id*, version_number INTEGER*, description TEXT*, effective dates | unique(type,version) |
| covenant_definition | covenant_template_id*, borrower_id*, facility_id?, contractual_reference VARCHAR(120)*, owner_assignment_id FK user_assignment?, effective dates | borrower/facility indexes |
| covenant_rule | covenant_definition_id*, rule_version_id* | unique(definition,rule_version) |
| covenant_formula | covenant_definition_id*, version_number INTEGER*, expression_ast JSONB*, measurement_unit VARCHAR(24)*, rounding_scale SMALLINT*, effective dates | unique(definition,version); controlled AST, not executable code |
| financial_variable | code VARCHAR(80)*, name VARCHAR(160)*, unit VARCHAR(24)*, value_basis VARCHAR(24)* | unique code |
| covenant_threshold | covenant_definition_id*, comparison VARCHAR(16)*, lower_value/upper_value NUMERIC(24,10)?, period_from/to DATE*, risk_rating VARCHAR(24)?, effective dates | valid bounds/periods, no overlapping applicable approved values |
| covenant_testing_schedule | covenant_definition_id*, rule_schedule_id*, reporting_basis VARCHAR(24)* | indexed definition |
| covenant_test | covenant_definition_id*, covenant_formula_id*, covenant_threshold_id*, period_start/end DATE*, tester_subject VARCHAR(200)*, reviewer_subject VARCHAR(200)?, tested_at TIMESTAMPTZ*, approval_status VARCHAR(24)* | version-pinned immutable test; definition/period index |
| covenant_input | covenant_test_id*, financial_variable_id*, amount NUMERIC(24,10)*, unit VARCHAR(24)*, period_start/end DATE*, evidence_document_version_id FK document_version? | unique(test,variable,period); explicit missing input = absent row, not zero |
| covenant_result | covenant_test_id*, actual_value NUMERIC(24,10)?, compliance_status VARCHAR(32)*, explanation TEXT*, calculation_version VARCHAR(40)* | unique test; numeric missing only for incomplete/not-applicable outcomes |
| covenant_waiver | covenant_test_id*, requested_by VARCHAR(200)*, approved_by VARCHAR(200)?, decision VARCHAR(24)*, reason TEXT*, effective dates | requester != approver; original result never rewritten |
| covenant_amendment | covenant_definition_id*, previous_definition_id FK covenant_definition*, approval_reference VARCHAR(120)*, reason TEXT*, effective dates | retains historical definitions/tests; no effective-date inversion |

## Monitoring and workflow logical dictionary — Phases 5–6

| Entity | Columns and relationships | Constraints / indexes |
|---|---|---|
| trigger_definition | rule_version_id*, code VARCHAR(80)*, severity VARCHAR(24)*, effective dates | unique(code,rule_version) |
| trigger_instance | trigger_definition_id*, borrower_id*, facility_id?, source_event_id UUID*, status VARCHAR(32)*, detected_at TIMESTAMPTZ*, resolved_at TIMESTAMPTZ? | unique(definition,source_event); status/severity derived from version; borrower/status index |
| monitoring_exception | borrower_id*, facility_id?, trigger_instance_id?, covenant_test_id?, document_obligation_id?, category VARCHAR(32)*, severity VARCHAR(24)*, status VARCHAR(32)*, due_date DATE? | source/borrower/status indexes; at least one supported source or explicit manual reference |
| remediation_action | monitoring_exception_id*, owner_assignment_id FK user_assignment*, action_text TEXT*, target_date DATE*, completed_at TIMESTAMPTZ? | exception/status-date index |
| monitoring_task | workflow_instance_id?, owner_assignment_id FK user_assignment*, title VARCHAR(200)*, status VARCHAR(32)*, due_at TIMESTAMPTZ*, source_type VARCHAR(40)*, source_id UUID* | owner/status/due index; source resolver validates link |
| workflow_definition | code VARCHAR(80)*, version_number INTEGER*, rule_version_id*, effective dates | unique(code,version) |
| workflow_instance | workflow_definition_id*, source_type VARCHAR(40)*, source_id UUID*, status VARCHAR(32)*, started_at TIMESTAMPTZ*, finished_at TIMESTAMPTZ? | source and status/time indexes |
| workflow_approval | workflow_instance_id*, maker_subject/checker_subject VARCHAR(200)*, step_number INTEGER*, decision VARCHAR(24)*, decided_at TIMESTAMPTZ* | maker != checker; unique(instance,step,checker); append-only |
| notification | recipient_user_id FK app_user*, workflow_instance_id?, channel VARCHAR(24)*, template_code VARCHAR(80)*, delivery_status VARCHAR(24)*, idempotency_key VARCHAR(160)*, attempts INTEGER*, sent_at TIMESTAMPTZ? | unique idempotency key; recipient/status index; no sensitive payload in logs |
| audit_event | See physical dictionary; later evidence links for approvals/rule/formula versions added by migration | append-only privileges and retention managed by infrastructure |

## Migration and integrity policy

Never modify an applied migration. Add a new versioned script and test upgrade/validation.
Flyway baseline-on-migrate and clean are disabled. Existing unknown schemas fail rather
than being silently adopted. Tests migrate a randomly named `pmh_test_*` schema and
remove only that test-owned schema. No database reset or data deletion of PMH tables.
Important FK columns get lookup indexes; collection endpoints use stable id tie-breakers,
bounded pagination and allowlisted sorting. Future phase designs must supply executable
constraints and query plans before their modules are accepted.
