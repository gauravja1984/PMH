# Development and deployment guide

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
