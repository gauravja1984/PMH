# PMH — Portfolio Monitoring Hub

Enterprise commercial-lending monitoring foundation for Mid-Market and EMM.
**Scope: Phase 0 only. No business modules have been started. Not bank-production ready.**

## Start here

Read [development status](docs/DEVELOPMENT_STATUS.md), [architecture](docs/SOLUTION_ARCHITECTURE.md)
and the [roadmap](docs/DEVELOPMENT_PLAN.md) before changing the application.
The original requirements are retained in `attached_assets/`.

Microsoft Entra integration is implemented but live SSO acceptance is still open.
Administrator setup: [Entra SSO handoff](docs/ENTRA_SSO_SETUP.md). The Security page
shows configuration errors, the exact standalone MSAL callback URI and live API checks.
Placeholder identifiers do not enable sign-in or close the Phase 0 gate.

## Project structure

| Location | Responsibility |
|---|---|
| `artifacts/pmh-web` | Angular standalone shell, lazy routes, SCSS and component system |
| `backend` | Java 21 / Maven / Spring Boot modular-monolith foundation |
| `backend/src/main/resources/db/migration` | Authoritative Flyway migrations |
| `lib/api-spec/openapi.yaml` | API-first, versioned foundation contract |
| `docs` | Architecture, security, logical data model, roadmap and verification evidence |
| `compose.yaml`, `infra` | Portable Docker development environment |
| `artifacts/api-server` | Backend service registration/launcher; its original Express source is inactive |
| `lib/db` | Unused template; do not push Drizzle schemas into the PMH database |

## Prerequisites and commands

Java 21, Maven 3.9+, Node 24 and pnpm 10 (npm-compatible Angular workspace).
Use the checked-in pnpm lockfile; do not create a second npm lockfile.

```sh
pnpm install --frozen-lockfile
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/pmh-web run build
pnpm --filter @workspace/pmh-web run test
mvn -B -f backend/pom.xml verify
# Development migrations: explicit, never production startup DDL
sh backend/dev-migrate.sh
sh backend/dev-run.sh
```

The managed preview starts the Angular web service and Spring backend separately.
The backend accepts `PMH_JDBC_URL`, `PMH_DB_USERNAME`, `PMH_DB_PASSWORD`; the
workspace-only launcher maps existing PostgreSQL environment variables without logging them.
Outside this environment, standard JDBC settings work without any Replit dependency.
See [deployment guide](docs/DEPLOYMENT_GUIDE.md) for Docker and environment profiles.

## Phase gate

Run all local build/unit/integration/migration checks, then perform the external
Docker Compose and enterprise identity-provider checks. Until outstanding Phase 0
gates in `DEVELOPMENT_STATUS.md` are closed, **do not begin Phase 1**.
No lending metrics, sample portfolio records or unimplemented CRUD screens are presented as working features.

## Documentation

See `docs/PRODUCT_REQUIREMENTS.md` for domain boundaries, `docs/DATABASE_DESIGN.md`
for physical foundation tables versus future logical entities, and
`docs/TESTING_STRATEGY.md` for repeatable checks.
