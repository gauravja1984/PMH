#!/usr/bin/env bash
# Called only inside verify-compose.sh's owned disposable stack and cleanup trap.
set -euo pipefail
: "${COMPOSE_PROJECT_NAME:?Set the owned disposable project}"
[[ "$COMPOSE_PROJECT_NAME" =~ ^pmh-ci-[a-z0-9][a-z0-9-]*$ ]]
evidence=generated-artifacts/compose
test "$(cat "$evidence/owned-project")" = "$COMPOSE_PROJECT_NAME"
compose() { docker compose -f compose.yaml -p "$COMPOSE_PROJECT_NAME" "$@"; }
base=http://localhost:8088
export PMH_ENTRA_TENANT_ID= PMH_ENTRA_SPA_CLIENT_ID= PMH_ENTRA_API_CLIENT_ID= PMH_ENTRA_API_SCOPE=

# Verify actual built-image bytes through Nginx, not merely source/build listings.
for asset in redirect.html redirect.js msal-redirect-bridge.min.js; do
  curl --fail --silent --show-error --max-time 20 -D "$evidence/$asset.headers" \
    "$base/auth/$asset" > "$evidence/$asset"
  compose exec -T web cat "/usr/share/nginx/html/auth/$asset" > "$evidence/image-$asset"
  cmp "$evidence/$asset" "$evidence/image-$asset"
done
python3 - "$evidence" <<'PY'
import pathlib, re, sys
p = pathlib.Path(sys.argv[1])
html = (p / "redirect.html").read_text()
assert "<pmh-root" not in html and "<base" not in html.lower()
assert re.findall(r'<script defer src="([^"]+)"', html) == [
    "./msal-redirect-bridge.min.js", "./redirect.js"]
assert "script-src 'self'" in html
for asset in ("redirect.html", "redirect.js", "msal-redirect-bridge.min.js"):
    body = (p / asset).read_text()
    headers = (p / f"{asset}.headers").read_text().lower()
    assert body and "<pmh-root" not in body, asset
    assert "text/html" in headers if asset.endswith(".html") else "javascript" in headers
    assert "x-content-type-options: nosniff" in headers
print("PASS: all three standalone callback assets served with correct types and exact image bytes")
PY
node --check "$evidence/redirect.js"
node --check "$evidence/msal-redirect-bridge.min.js"
code=$(curl --silent --show-error --max-time 20 -o "$evidence/missing-auth-asset.html" \
  -w '%{http_code}' "$base/auth/not-a-real-asset.js")
test "$code" = 404

check_auth() {
  local stage=$1 state=$2 security=$3
  # Inspect only these four public settings; never dump the API environment.
  for key in PMH_ENTRA_TENANT_ID PMH_ENTRA_SPA_CLIENT_ID PMH_ENTRA_API_CLIENT_ID PMH_ENTRA_API_SCOPE; do
    actual=$(compose exec -T api printenv "$key")
    test "$actual" = "${!key}"
  done
  curl --fail --silent --show-error --max-time 20 -D "$evidence/auth-$stage.headers" \
    "$base/api/v1/platform/auth-configuration" > "$evidence/auth-$stage.json"
  curl --fail --silent --show-error --max-time 20 \
    "$base/api/v1/platform/status" > "$evidence/auth-$stage-status.json"
  python3 - "$evidence" "$stage" "$state" "$security" <<'PY'
import json, os, pathlib, sys
p, stage, state, security = pathlib.Path(sys.argv[1]), *sys.argv[2:]
body = json.loads((p / f"auth-{stage}.json").read_text())
headers = (p / f"auth-{stage}.headers").read_text().lower()
assert "no-store" in headers and "application/json" in headers
assert set(body) == {"provider", "state", "enabled", "tenantId", "clientId", "authority", "scope", "errors"}, body
assert body["provider"] == "MICROSOFT_ENTRA" and body["state"] == state, body
assert body["enabled"] is (state == "READY"), body
if state == "READY":
    assert body["tenantId"] == os.environ["PMH_ENTRA_TENANT_ID"]
    assert body["clientId"] == os.environ["PMH_ENTRA_SPA_CLIENT_ID"]
    assert body["authority"] == "https://login.microsoftonline.com/" + body["tenantId"]
    assert body["scope"] == os.environ["PMH_ENTRA_API_SCOPE"] and body["errors"] == []
else:
    assert all(body[k] == "" for k in ("tenantId", "clientId", "authority", "scope")), body
    assert body["errors"] and all(isinstance(e, str) for e in body["errors"]), body
status = json.loads((p / f"auth-{stage}-status.json").read_text())
assert status["securityMode"] == security, status
assert status["businessModulesEnabled"] is False and status["phase"] == "PHASE_0", status
print(f"PASS: {stage}: four environment settings match; no-store public-only configuration {state}; {security}; business modules false")
PY
  for endpoint in context diagnostics; do
    for mode in anonymous invalid-bearer; do
      args=()
      if [ "$mode" = invalid-bearer ]; then
        args=(-H 'Authorization: Bearer synthetic-invalid-token')
      fi
      name="auth-$stage-$endpoint-$mode"
      code=$(curl --silent --show-error --max-time 20 "${args[@]}" \
        -H "X-Correlation-ID: $name" -D "$evidence/$name.headers" \
        -o "$evidence/$name.json" -w '%{http_code}' "$base/api/v1/platform/$endpoint")
      test "$code" = 401
      python3 - "$evidence" "$name" <<'PY'
import json, pathlib, sys
p, name = pathlib.Path(sys.argv[1]), sys.argv[2]
body = json.loads((p / f"{name}.json").read_text())
headers = (p / f"{name}.headers").read_text().lower()
assert body["status"] == 401 and body["correlationId"] == name, body
assert "application/problem+json" in headers and "www-authenticate: bearer" in headers
assert "x-content-type-options: nosniff" in headers and "x-frame-options: deny" in headers
print(f"PASS: {name}: correlated HTTP 401 Problem Detail")
PY
    done
  done
}
recreate_api() {
  compose up -d --no-deps --no-build --force-recreate api
  # Reset Nginx's resolved upstream address and its previous healthy state.
  compose restart web
  # web's readiness check traverses Nginx to the recreated API.
  compose up -d --no-deps --no-build --wait --wait-timeout 180 web
}
check_auth empty UNCONFIGURED UNCONFIGURED_FAIL_CLOSED
export PMH_ENTRA_TENANT_ID=placeholder-tenant
export PMH_ENTRA_SPA_CLIENT_ID=placeholder-spa
export PMH_ENTRA_API_CLIENT_ID=placeholder-api
export PMH_ENTRA_API_SCOPE=placeholder-scope
recreate_api
check_auth invalid INVALID ENTRA_INVALID_FAIL_CLOSED
export PMH_ENTRA_TENANT_ID=11111111-1111-4111-8111-111111111111
export PMH_ENTRA_SPA_CLIENT_ID=22222222-2222-4222-8222-222222222222
export PMH_ENTRA_API_CLIENT_ID=33333333-3333-4333-8333-333333333333
export PMH_ENTRA_API_SCOPE=api://33333333-3333-4333-8333-333333333333/access_as_user
recreate_api
check_auth synthetic-ready READY ENTRA_CONFIGURED_UNVERIFIED
# Prove API ID is independently wired, not inferred from the scope.
export PMH_ENTRA_API_CLIENT_ID=44444444-4444-4444-8444-444444444444
recreate_api
check_auth mismatched-api INVALID ENTRA_INVALID_FAIL_CLOSED
# Partial settings must not fall back to permissive development authentication.
export PMH_ENTRA_SPA_CLIENT_ID= PMH_ENTRA_API_CLIENT_ID= PMH_ENTRA_API_SCOPE=
recreate_api
check_auth partial INVALID ENTRA_INVALID_FAIL_CLOSED
# Restore the original state before persistence/recovery checks and snapshots.
export PMH_ENTRA_TENANT_ID=
recreate_api
check_auth reset UNCONFIGURED UNCONFIGURED_FAIL_CLOSED
echo "PASS: synthetic configuration checks only; real Microsoft sign-in remains UNVERIFIED"
