# PMH — Portfolio Monitoring Hub

Commercial-lending contractual monitoring platform for Mid-Market and EMM.
Read README.md, docs/DEVELOPMENT_PLAN.md and docs/DEVELOPMENT_STATUS.md before changes.
Architecture rationale is in docs/ARCHITECTURE_DECISIONS.md.

## Authoritative application

- `artifacts/pmh-web`: Angular 21 standalone shell, Angular Material, RxJS, SCSS, lazy routes.
- `backend`: Java 21, Spring Boot 3.5.x, Maven, JPA, Spring Security and Flyway.
- `lib/api-spec/openapi.yaml`: authoritative OpenAPI 3.1 foundation contract.
- `backend/src/main/resources/db/migration`: authoritative database migrations.
- `docs`: architecture, data model, roadmap, security and current verification evidence.

## Run and verify

- Web workflow: `artifacts/pmh-web: web`.
- Backend workflow: `artifacts/api-server: API Server` now runs Spring through its package launcher.
- `pnpm --filter @workspace/pmh-web run test` / `run build`.
- `mvn -B -f backend/pom.xml verify` needs real development PostgreSQL.
- `sh backend/dev-migrate.sh` explicitly applies development migrations.
- `pnpm --filter @workspace/api-spec run codegen` after contract changes.
- `pnpm run typecheck` checks the entire TypeScript workspace.

## Environment and safety

Standard portable DB settings: PMH_JDBC_URL, PMH_DB_USERNAME, PMH_DB_PASSWORD.
The dev-only bridge maps existing DATABASE_URL internally; never print credentials.
Tests use uniquely named, owned schemas and remove only those test schemas.
Production startup Flyway is disabled; managed production schema application belongs to Publish.
External bank-managed PostgreSQL uses an independently approved release migration job.
Default security rejects all bearer tokens until an approved OIDC issuer is configured.
Microsoft Entra is the selected enterprise IdP. The four PMH_ENTRA_* values are runtime
API configuration; invalid/partial values fail closed. MSAL 5 uses the standalone
`auth/redirect.html` bridge, not the Angular root page. See docs/ENTRA_SSO_SETUP.md.

## Gotchas

- The artifact was scaffolded as React for registration; its actual runtime is Angular. Do not reintroduce React.
- Existing Express source and Drizzle/shared React libraries are inactive template compatibility code.
  Do not use Drizzle push or run the old Express server against PMH.
- API paths are handled by Spring at full `/api` context path. Use same-origin `/api` in Angular.
- Managed workflow commands may run in the artifact directory. Package scripts resolve backend paths.
- Do not run a JAR directly from a path Maven will overwrite while preview serves.
  The development launcher uses an immutable runtime snapshot.
- Dockerfiles/Compose are portable external-runner recipes; no Docker engine is available here.
- Native Federation independent remotes are designed, not installed or runtime-verified yet.
- This is not a production-certified banking platform; consult documented external gates.
