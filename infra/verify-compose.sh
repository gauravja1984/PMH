#!/usr/bin/env bash
# Only disposable CI projects: never migrate or delete an existing development DB.
set -euo pipefail
case "${COMPOSE_PROJECT_NAME:-}" in
  pmh-ci-*) ;;
  *) echo "Set a unique COMPOSE_PROJECT_NAME beginning pmh-ci- for a disposable run." >&2; exit 1 ;;
esac
: "${PMH_DB_PASSWORD:?Provide a disposable test password}"
evidence=generated-artifacts/compose
mkdir -p "$evidence"
date -u +'%Y-%m-%dT%H:%M:%SZ'
git rev-parse HEAD
docker version
docker compose version
docker compose config --quiet
# Refuse reuse of an existing project's data, including stopped containers/volumes.
test -z "$(docker ps -aq --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME")"
test -z "$(docker volume ls -q --filter "label=com.docker.compose.project=$COMPOSE_PROJECT_NAME")"
docker compose build --pull
docker compose up -d --wait --wait-timeout 120 db
docker compose run --rm migrate migrate
docker compose run --rm migrate validate
docker compose run --rm migrate migrate
docker compose up -d --no-build --wait --wait-timeout 240 api web
docker compose ps --all
curl --fail --silent --show-error --max-time 20 \
  http://localhost:8088/api/actuator/health/readiness > "$evidence/readiness.json"
curl --fail --silent --show-error --max-time 20 \
  http://localhost:8088/api/v1/platform/status > "$evidence/status.json"
python3 - "$evidence" <<'PY'
import json, pathlib, sys
p = pathlib.Path(sys.argv[1])
assert json.loads((p / "readiness.json").read_text())["status"] == "UP"
status = json.loads((p / "status.json").read_text())
assert status["database"] == "UP", status
assert status["migrations"] == 1, status
assert status["phase"] == "PHASE_0", status
assert status["securityMode"] == "UNCONFIGURED_FAIL_CLOSED", status
assert status["businessModulesEnabled"] is False, status
print("PASS: readiness UP, database UP, migration count 1, Phase 0, fail-closed security")
PY
for path in / /security; do
  curl --fail --silent --show-error --max-time 20 "http://localhost:8088$path" |
    grep -q '<pmh-root'
done
for mode in anonymous invalid-bearer; do
  args=()
  if [ "$mode" = invalid-bearer ]; then
    args=(-H 'Authorization: Bearer synthetic-invalid-token')
  fi
  code=$(curl --silent --show-error --max-time 20 "${args[@]}" \
    -H "X-Correlation-ID: compose-$mode" \
    -D "$evidence/$mode.headers" -o "$evidence/$mode.json" -w '%{http_code}' \
    http://localhost:8088/api/v1/platform/context)
  test "$code" = 401
  python3 - "$evidence" "$mode" <<'PY'
import json, pathlib, sys
p, mode = pathlib.Path(sys.argv[1]), sys.argv[2]
body = json.loads((p / f"{mode}.json").read_text())
assert body["status"] == 401, body
assert body["correlationId"] == f"compose-{mode}", body
headers = (p / f"{mode}.headers").read_text().lower()
assert "application/problem+json" in headers, headers
assert f"x-correlation-id: compose-{mode}" in headers, headers
assert "x-content-type-options: nosniff" in headers, headers
assert "x-frame-options: deny" in headers, headers
print(f"PASS: {mode} rejected with correlated HTTP 401 Problem Detail and security headers")
PY
done
docker compose exec -T db psql -X -U pmh -d pmh -v ON_ERROR_STOP=1 <<'SQL'
DO $$
BEGIN
  IF (SELECT count(*) FROM pmh.flyway_schema_history WHERE success AND version = '1') <> 1
    OR (SELECT count(*) FROM pmh.flyway_schema_history WHERE version IS NOT NULL) <> 1 THEN
    RAISE EXCEPTION 'Expected exactly one successful V1 migration';
  END IF;
  IF (SELECT array_agg(table_name::text ORDER BY table_name) FROM information_schema.tables
      WHERE table_schema = 'pmh' AND table_type = 'BASE TABLE')
      IS DISTINCT FROM ARRAY['audit_event','consumer_receipt','flyway_schema_history','outbox_event'] THEN
    RAISE EXCEPTION 'Unexpected foundation schema tables';
  END IF;
  IF EXISTS (SELECT 1 FROM pmh.audit_event) OR EXISTS (SELECT 1 FROM pmh.outbox_event)
    OR EXISTS (SELECT 1 FROM pmh.consumer_receipt) THEN
    RAISE EXCEPTION 'Expected empty infrastructure data';
  END IF;
END $$;
BEGIN;
INSERT INTO pmh.audit_event
  (id, actor, action, aggregate_type, aggregate_id, correlation_id, source_system)
VALUES ('00000000-0000-4000-8000-000000000001', 'synthetic-ci', 'SMOKE',
  'FOUNDATION_TEST', '00000000-0000-4000-8000-000000000002', 'compose-smoke', 'ci');
ROLLBACK;
SELECT version, description, success FROM pmh.flyway_schema_history WHERE version IS NOT NULL;
SELECT count(*) AS audit_rows_after_rollback FROM pmh.audit_event;
SQL
for service in api web; do
  id=$(docker compose ps -q "$service")
  uid=$(docker exec "$id" id -u)
  test "$uid" != 0
  echo "PASS: $service runs as uid $uid"
  docker inspect --format '{{json .NetworkSettings.Ports}}' "$id"
done
for service in db api; do
  id=$(docker compose ps -q "$service")
  test "$(docker inspect --format '{{json .HostConfig.PortBindings}}' "$id")" = '{}'
done
docker compose images
echo "PASS: container foundation smoke checks completed"
