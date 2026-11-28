# Development and deployment guide

## Entra runtime configuration

Configure `PMH_ENTRA_TENANT_ID`, `PMH_ENTRA_SPA_CLIENT_ID`,
`PMH_ENTRA_API_CLIENT_ID` and `PMH_ENTRA_API_SCOPE` on the API, not in frontend source.
Use environment-specific app registrations and redirect URIs. No SPA client secret is required.
The frontend loads allowlisted public identifiers from the API at runtime; restart the API
after changes and use Security → Reload configuration. Invalid identifiers keep sign-in disabled.
For Entra, do not also configure generic OIDC settings or activate `dev-auth`.
See ENTRA_SSO_SETUP.md for permissions, consent, test access and production restrictions.
Deploy the static `/auth/redirect.html`, `redirect.js` and Microsoft redirect-bridge asset
together. The callback must remain a standalone page without Angular/router initialization.
Docker Compose forwards the four optional identifiers to the API; empty values preserve
unconfigured, fail-closed behavior. A production deployment needs its own approved values.

## Native preview

Java 21/Maven run `backend/target/pmh-platform.jar` behind `/api`.
Angular runs its managed service at `/`; no extra proxy inside application code.
First package backend, explicitly migrate development DB using `backend/dev-migrate.sh`,
then start `backend/dev-run.sh`. Neither the normal nor production profile automatically migrates.
The launcher uses standard environment injection. It never prints credentials.
The development launcher builds then runs an immutable temporary snapshot under `.local`;
Maven can repackage `target/` during tests without corrupting the running preview.

`PMH_JDBC_URL`, `PMH_DB_USERNAME`, `PMH_DB_PASSWORD` are portable JDBC settings.
Dev-only environment bridge maps existing workspace `DATABASE_URL` to JDBC internally.
`PORT` controls binding. UTC is the database instant convention. JPA validates schema.

## Docker development (external Docker engine required)

Set `PMH_DB_PASSWORD` securely in your local shell or ignored `.env`; do not commit it.
```sh
docker compose config --quiet
docker compose up --build -d --wait
curl --fail http://localhost:8088/api/v1/platform/status
curl --fail http://localhost:8088/api/actuator/health/readiness
docker compose logs --no-log-prefix api
docker compose down
```
Compose starts PostgreSQL, an explicit Flyway migration job, API, and Nginx/Angular ingress.
Database binds no external host port; API is internal to the Compose network.
Named `pmh_pgdata` volume retains development records. `docker compose down` preserves it.
Deleting that volume destroys all local development data; never do that for valuable records.
The CI cleanup removes volumes only on its disposable synthetic runner.
Docker execution is NOT verified inside this environment.

### Disposable external verification

`.github/workflows/foundation.yml` runs `bash infra/verify-compose.sh` on an
Ubuntu GitHub Actions runner. It builds both images, explicitly applies and validates
Flyway, repeats migration to check idempotence, then checks readiness, status, Angular
deep links, fail-closed authentication, schema contents, synthetic audit rollback,
nonroot application users and unpublished database/API ports.

For an equivalent external run, set a **new** project name beginning `pmh-ci-` and
a disposable `PMH_DB_PASSWORD`, then execute the script from the repository root.
The script refuses to reuse an existing project's containers or volumes.
Its evidence is written to ignored `generated-artifacts/compose/`.
After saving diagnostics, remove only that disposable project with
`docker compose down --volumes --remove-orphans` in the same shell/project context.
That command destroys the selected project's database; never use it for valuable data.

The workflow retains verification output, HTTP payloads/headers, service state and
container logs as a run-specific artifact for 14 days, including on failure. It always
removes its disposable stack. The durable run URL, tested revision and actual outcome
belong in `docs/DEVELOPMENT_STATUS.md`; a checked-in workflow alone is not passing evidence.

## Production variants

- **Replit-managed PostgreSQL:** Publish owns applying development schema differences.
  Keep startup Flyway disabled. Do not add migration build/start hooks against managed production.
- **Bank-managed external PostgreSQL:** DBA-approved separate release migration job using Flyway,
  reviewed SQL, expand/contract changes and least-privilege application credentials.

Build Angular static assets and immutable Java artifact; use approved production base images,
nonroot runtime, TLS ingress, restrictive network policy and trusted OIDC issuer/audience.
Do not activate development profiles or expose foundation docs/Swagger publicly in a bank.
Set resource limits, pool budgets across replicas, readiness/liveness, structured log retention,
central metrics/tracing, encrypted storage and tested backup/restore through platform operations.
CI checks are a foundation, not bank release approval. No production deployment was performed.
