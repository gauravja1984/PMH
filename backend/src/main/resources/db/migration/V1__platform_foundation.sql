-- Infrastructure only. No lending/master-data business module is introduced.
CREATE TABLE audit_event (
    id UUID PRIMARY KEY,
    actor VARCHAR(128) NOT NULL CHECK (length(trim(actor)) > 0),
    action VARCHAR(100) NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    aggregate_id UUID NOT NULL,
    correlation_id VARCHAR(64) NOT NULL,
    occurred_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    source_system VARCHAR(80) NOT NULL,
    change_summary TEXT
);
CREATE INDEX ix_audit_aggregate_time ON audit_event (aggregate_type, aggregate_id, occurred_at);
CREATE INDEX ix_audit_correlation ON audit_event (correlation_id);

CREATE TABLE outbox_event (
    id UUID PRIMARY KEY,
    aggregate_id UUID NOT NULL,
    aggregate_type VARCHAR(100) NOT NULL,
    event_type VARCHAR(150) NOT NULL,
    schema_version INTEGER NOT NULL DEFAULT 1 CHECK (schema_version > 0),
    payload JSONB NOT NULL,
    correlation_id VARCHAR(64) NOT NULL,
    created_by VARCHAR(128) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_by VARCHAR(128) NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    available_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMPTZ,
    attempts INTEGER NOT NULL DEFAULT 0 CHECK (attempts >= 0),
    status VARCHAR(16) NOT NULL DEFAULT 'PENDING' CHECK (status IN ('PENDING','PUBLISHED','DEAD_LETTER')),
    version BIGINT NOT NULL DEFAULT 0 CHECK (version >= 0),
    CONSTRAINT ck_outbox_publication CHECK ((status = 'PUBLISHED') = (published_at IS NOT NULL))
);
CREATE INDEX ix_outbox_pending ON outbox_event (available_at, created_at) WHERE status = 'PENDING';

CREATE TABLE consumer_receipt (
    event_id UUID NOT NULL REFERENCES outbox_event(id) ON DELETE RESTRICT,
    consumer_name VARCHAR(100) NOT NULL,
    processed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (event_id, consumer_name),
    CHECK (length(trim(consumer_name)) > 0)
);
-- No triggers, ownership transfers or grants. Production audit retention/privileges
-- are an infrastructure gate, not an unverified claim of database immutability.
