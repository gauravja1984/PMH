#!/usr/bin/env bash
# Only disposable CI projects: never migrate or delete an existing development DB.
set -euo pipefail
if ! [[ "${COMPOSE_PROJECT_NAME:-}" =~ ^pmh-ci-[a-z0-9][a-z0-9-]*$ ]]; then
  echo "Set a unique lowercase COMPOSE_PROJECT_NAME beginning pmh-ci- for a disposable run." >&2
  exit 1
fi
: "${PMH_DB_PASSWORD:?Provide a disposable test password}"
# This suite controls only synthetic public identifiers, not ambient tenant settings.
export PMH_ENTRA_TENANT_ID= PMH_ENTRA_SPA_CLIENT_ID= PMH_ENTRA_API_CLIENT_ID= PMH_ENTRA_API_SCOPE=
evidence=generated-artifacts/compose
mkdir -p "$evidence"
# Always use the checked-in stack, never an ambient Compose override.
compose() { docker compose -f compose.yaml -p "$COMPOSE_PROJECT_NAME" "$@"; }
restore_project=$COMPOSE_PROJECT_NAME-restore
restore_compose() { docker compose -f compose.yaml -p "$restore_project" "$@"; }
date -u +'%Y-%m-%dT%H:%M:%SZ'
git rev-parse HEAD
docker version
docker compose version
compose config --quiet
# Refuse reuse of an existing project's data, including stopped containers/volumes.
for project in "$COMPOSE_PROJECT_NAME" "$restore_project"; do
  resources=$(docker ps -aq --filter "label=com.docker.compose.project=$project")
  test -z "$resources"
  resources=$(docker volume ls -q --filter "label=com.docker.compose.project=$project")
  test -z "$resources"
  resources=$(docker network ls -q --filter "label=com.docker.compose.project=$project")
  test -z "$resources"
  # Also reject name collisions with resources that have no Compose labels.
  volume_names=$(docker volume ls --format '{{.Name}}')
  network_names=$(docker network ls --format '{{.Name}}')
  if grep -Fxq "${project}_pmh_pgdata" <<< "$volume_names" ||
    grep -Fxq "${project}_default" <<< "$network_names"; then
    echo "Refusing existing named storage/network for $project" >&2
    exit 1
  fi
done
# Arm cleanup only after proving ownership; refusal must never delete existing data.
printf '%s\n' "$COMPOSE_PROJECT_NAME" > "$evidence/owned-project"
printf '%s\n' "$restore_project" > "$evidence/owned-restore-project"
cleanup() {
  result=$?
  trap - EXIT
  bash infra/cleanup-compose.sh || result=1
  exit "$result"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
compose build --pull
compose up -d --wait --wait-timeout 120 db
compose run --rm migrate migrate
compose run --rm migrate validate
compose run --rm migrate migrate
compose up -d --no-build --wait --wait-timeout 240 api web
compose ps --all
check_platform() {
local stage=$1
curl --fail --silent --show-error --max-time 20 \
  http://localhost:8088/api/actuator/health/readiness > "$evidence/$stage-readiness.json"
curl --fail --silent --show-error --max-time 20 \
  http://localhost:8088/api/v1/platform/status > "$evidence/$stage-status.json"
python3 - "$evidence" "$stage" <<'PY'
import json, pathlib, sys
p, stage = pathlib.Path(sys.argv[1]), sys.argv[2]
assert json.loads((p / f"{stage}-readiness.json").read_text())["status"] == "UP"
status = json.loads((p / f"{stage}-status.json").read_text())
assert status["database"] == "UP", status
assert status["migrations"] == 1, status
assert status["phase"] == "PHASE_0", status
assert status["securityMode"] == "UNCONFIGURED_FAIL_CLOSED", status
assert status["businessModulesEnabled"] is False, status
print(f"PASS: {stage}: readiness UP, database UP, migration count 1, Phase 0, fail-closed security")
PY
}
check_platform initial
bash infra/verify-compose-auth.sh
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
compose exec -T db psql -X -U pmh -d pmh -v ON_ERROR_STOP=1 <<'SQL'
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
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pmh.audit_event) THEN
    RAISE EXCEPTION 'Rollback left audit data behind';
  END IF;
END $$;
SELECT version, description, success FROM pmh.flyway_schema_history WHERE version IS NOT NULL;
SELECT count(*) AS audit_rows_after_rollback FROM pmh.audit_event;
SQL
# Commit only synthetic Phase 0 infrastructure fixtures; no business tables/data.
compose exec -T db psql -X -U pmh -d pmh -v ON_ERROR_STOP=1 < infra/persistence-seed.sql
snapshot() {
  compose exec -T db psql -X -qAt -U pmh -d pmh -v ON_ERROR_STOP=1 \
    < infra/persistence-snapshot.sql > "$evidence/$1-data.json"
  for service in db api web; do
    id=$(compose ps -q "$service")
    docker inspect --format '{{.Id}} {{.State.StartedAt}}' "$id" > "$evidence/$1-$service.txt"
  done
  id=$(compose ps -q db)
  volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}' "$id")
  test -n "$volume"
  test "$(docker volume inspect --format '{{index .Labels "com.docker.compose.project"}}' "$volume")" = "$COMPOSE_PROJECT_NAME"
  docker volume inspect --format '{{.Name}} {{.CreatedAt}}' "$volume" > "$evidence/$1-volume.txt"
}
snapshot baseline
verify_persistence() {
  local stage=$1
  check_platform "$stage"
  compose run --rm migrate validate
  compose run --rm migrate migrate
  snapshot "$stage"
  python3 - "$evidence" "$stage" <<'PY'
import json, pathlib, sys
p, stage = pathlib.Path(sys.argv[1]), sys.argv[2]
baseline = json.loads((p / "baseline-data.json").read_text())
assert all(len(baseline[t]) == 1 for t in ("audit_event", "outbox_event", "consumer_receipt"))
assert baseline == json.loads((p / f"{stage}-data.json").read_text()), "Records or Flyway history changed"
assert (p / "baseline-volume.txt").read_text() == (p / f"{stage}-volume.txt").read_text(), "Owned volume replaced"
for service in ("db", "api", "web"):
    before_id, before_start = (p / f"baseline-{service}.txt").read_text().split()
    after_id, after_start = (p / f"{stage}-{service}.txt").read_text().split()
    assert before_start != after_start, f"{service} did not restart"
    assert (before_id == after_id) == (stage == "restart"), f"{service}: unexpected container identity"
print(f"PASS: {stage}: all three synthetic records and full Flyway history unchanged; same owned volume; container lifecycle verified")
PY
}
# Restart existing containers, waiting for PostgreSQL before application startup.
compose stop web api
compose restart db
compose up -d --no-deps --wait --wait-timeout 120 db
compose start api web
compose up -d --no-deps --wait --wait-timeout 240 api web
verify_persistence restart
# Replace containers, not storage. No down -v or volume removal until final cleanup.
compose stop web api db
compose up -d --no-deps --force-recreate --wait --wait-timeout 120 db
compose up -d --no-deps --no-build --force-recreate --wait --wait-timeout 240 api web
verify_persistence recreate
for service in api web; do
  id=$(compose ps -q "$service")
  uid=$(docker exec "$id" id -u)
  test "$uid" != 0
  echo "PASS: $service runs as uid $uid"
  docker inspect --format '{{json .NetworkSettings.Ports}}' "$id"
done
for service in db api; do
  id=$(compose ps -q "$service")
  test "$(docker inspect --format '{{json .HostConfig.PortBindings}}' "$id")" = '{}'
done
compose images
# Separate recovery rehearsal: the source volume is NOT mounted by the target.
# Quiesce writers and retain a custom-format PostgreSQL archive outside Docker.
compose stop web api
compose exec -T db psql -X -qAt -U pmh -d pmh -v ON_ERROR_STOP=1 \
  < infra/persistence-snapshot.sql > "$evidence/backup-source-data.json"
compose exec -T db pg_dump -U pmh -d pmh --format=custom --no-owner --no-acl \
  > "$evidence/infrastructure.dump"
test -s "$evidence/infrastructure.dump"
sha256sum "$evidence/infrastructure.dump" > "$evidence/backup.sha256"
compose exec -T db pg_restore --list < "$evidence/infrastructure.dump" > "$evidence/backup-contents.txt"
compose stop db

# Start ONLY a fresh database; never migrate/seed the target before restoring.
restore_compose up -d --wait --wait-timeout 120 db
target_id=$(restore_compose ps -q db)
target_volume=$(docker inspect --format '{{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}}' "$target_id")
test "$target_volume" = "${restore_project}_pmh_pgdata"
test "$(docker volume inspect --format '{{index .Labels "com.docker.compose.project"}}' "$target_volume")" = "$restore_project"
docker volume inspect --format '{{.Name}} {{.CreatedAt}}' "$target_volume" > "$evidence/restore-volume.txt"
test "$target_volume" != "$(cut -d ' ' -f1 "$evidence/baseline-volume.txt")"
restore_compose exec -T db psql -X -qAt -U pmh -d pmh -v ON_ERROR_STOP=1 \
  -c "SELECT count(*) FROM information_schema.tables WHERE table_schema NOT IN ('pg_catalog','information_schema');" \
  > "$evidence/restore-empty-table-count.txt"
test "$(cat "$evidence/restore-empty-table-count.txt")" = 0
sha256sum --check "$evidence/backup.sha256"
restore_compose exec -T db pg_restore -U pmh -d pmh --exit-on-error \
  --single-transaction --no-owner --no-acl < "$evidence/infrastructure.dump" \
  2> "$evidence/restore.log"
restore_snapshot() {
  restore_compose exec -T db psql -X -qAt -U pmh -d pmh -v ON_ERROR_STOP=1 \
    < infra/persistence-snapshot.sql > "$evidence/$1-data.json"
}
restore_snapshot restored
restore_compose run --rm migrate validate
restore_compose run --rm migrate migrate
restore_snapshot restored-after-flyway
python3 - "$evidence" <<'PY' | tee "$evidence/backup-restore-result.txt"
import json, pathlib, sys
p = pathlib.Path(sys.argv[1])
source = json.loads((p / "backup-source-data.json").read_text())
assert source == json.loads((p / "baseline-data.json").read_text())
assert all(len(source[t]) == 1 for t in ("audit_event", "outbox_event", "consumer_receipt"))
assert source["flyway_schema_history"], "Missing Flyway history"
for stage in ("restored", "restored-after-flyway"):
    assert source == json.loads((p / f"{stage}-data.json").read_text()), f"{stage}: records/history changed"
print("PASS: backup restored to a distinct, initially empty owned volume with source database stopped")
print("PASS: all infrastructure rows/columns and full Flyway history match exactly; validate and repeat migrate unchanged")
PY
echo "PASS: container foundation smoke, persistence and separate backup/restore checks completed"
