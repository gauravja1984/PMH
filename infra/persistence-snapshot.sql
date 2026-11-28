-- Full rows, including timestamps/payloads/checksums, in deterministic order.
-- One statement gives a consistent snapshot of all four infrastructure tables.
SELECT jsonb_build_object(
    'audit_event', (SELECT coalesce(jsonb_agg(to_jsonb(a) ORDER BY id), '[]'::jsonb)
                    FROM pmh.audit_event a),
    'outbox_event', (SELECT coalesce(jsonb_agg(to_jsonb(o) ORDER BY id), '[]'::jsonb)
                     FROM pmh.outbox_event o),
    'consumer_receipt', (SELECT coalesce(jsonb_agg(to_jsonb(c) ORDER BY event_id, consumer_name), '[]'::jsonb)
                         FROM pmh.consumer_receipt c),
    'flyway_schema_history', (SELECT coalesce(jsonb_agg(to_jsonb(h) ORDER BY installed_rank), '[]'::jsonb)
                              FROM pmh.flyway_schema_history h)
);
