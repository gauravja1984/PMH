-- Disposable CI volume only. Never executed by application migrations/startup.
BEGIN;
INSERT INTO pmh.audit_event
    (id, actor, action, aggregate_type, aggregate_id, correlation_id, source_system, change_summary)
VALUES ('00000000-0000-4000-8000-000000000010', 'synthetic-ci', 'PERSISTENCE_CHECK',
    'FOUNDATION_TEST', '00000000-0000-4000-8000-000000000011',
    'compose-persistence', 'ci', 'Synthetic infrastructure persistence fixture');
INSERT INTO pmh.outbox_event
    (id, aggregate_id, aggregate_type, event_type, payload, correlation_id, created_by, updated_by)
VALUES ('00000000-0000-4000-8000-000000000012', '00000000-0000-4000-8000-000000000011',
    'FOUNDATION_TEST', 'SYNTHETIC_PERSISTENCE_CHECK', '{"synthetic":true,"scope":"PHASE_0"}',
    'compose-persistence', 'synthetic-ci', 'synthetic-ci');
INSERT INTO pmh.consumer_receipt (event_id, consumer_name)
VALUES ('00000000-0000-4000-8000-000000000012', 'synthetic-ci');
COMMIT;
