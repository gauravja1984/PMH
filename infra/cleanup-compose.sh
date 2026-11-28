#!/usr/bin/env bash
# Shared by the EXIT trap and Actions' always-run retry. Only CI-owned stacks.
set -euo pipefail
: "${COMPOSE_PROJECT_NAME:?Set the disposable source project}"
[[ "$COMPOSE_PROJECT_NAME" =~ ^pmh-ci-[a-z0-9][a-z0-9-]*$ ]] || exit 1
evidence=generated-artifacts/compose
result=0
for role in restore source; do
  project=$COMPOSE_PROJECT_NAME
  marker=$evidence/owned-project
  if [ "$role" = restore ]; then
    project=$COMPOSE_PROJECT_NAME-restore
    marker=$evidence/owned-restore-project
  fi
  [ -f "$marker" ] || continue
  if [ "$(cat "$marker")" != "$project" ]; then
    echo "Refusing cleanup: $role ownership marker mismatch" >&2
    result=1
    continue
  fi
  # A matching name alone is not proof of ownership. Never delete an unowned
  # volume/network, even if it was introduced after the initial preflight.
  owned=true
  for spec in "volume:${project}_pmh_pgdata" "network:${project}_default"; do
    kind=${spec%%:*}
    name=${spec#*:}
    if ! names=$(docker "$kind" ls --format '{{.Name}}'); then
      echo "Refusing cleanup: cannot establish $kind ownership" >&2
      owned=false
      continue
    fi
    if grep -Fxq "$name" <<< "$names"; then
      if [ "$(docker "$kind" inspect --format '{{index .Labels "com.docker.compose.project"}}' "$name")" != "$project" ]; then
        echo "Refusing cleanup: unowned $kind $name" >&2
        owned=false
      fi
    fi
  done
  if [ "$owned" != true ]; then
    result=1
    continue
  fi
  docker compose -f compose.yaml -p "$project" ps --all > "$evidence/$role-services.txt" 2>&1 || true
  docker compose -f compose.yaml -p "$project" logs --no-color > "$evidence/$role-containers.log" 2>&1 || true
  if docker compose -f compose.yaml -p "$project" down --volumes --remove-orphans > "$evidence/$role-cleanup.log" 2>&1 &&
    containers=$(docker ps -aq --filter "label=com.docker.compose.project=$project") && test -z "$containers" &&
    volumes=$(docker volume ls -q --filter "label=com.docker.compose.project=$project") && test -z "$volumes" &&
    networks=$(docker network ls -q --filter "label=com.docker.compose.project=$project") && test -z "$networks"; then
    echo "PASS: $role owned containers, network and volume removed" | tee -a "$evidence/$role-cleanup.log"
    rm "$marker"
  else
    cat "$evidence/$role-cleanup.log" >&2
    result=1
  fi
done
exit "$result"
