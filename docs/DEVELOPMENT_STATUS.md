# Current development status

## Scope lock
Phase 0 only. Phase 1 has NOT started. No business modules or lending data have been created.

## Current outcome

Native development foundation implemented and locally verified on 2026-11-28.
**Overall Phase 0 exit gate remains OPEN** for the external checks below.
This is not a claim of bank production readiness.

## Completed implementation
- Architecture: modular-monolith boundaries, target domain map, clean dependency rule and seven ADRs.
- Angular 21.2 standalone workspace: lazy routes, Material/SCSS tokens, RxJS/HTTP state,
  reactive form validation, host identity adapter contract and explicit unavailable states.
- Java 21 / Spring Boot 3.5.16 / Maven: platform probes, API record mapping,
  Bean Validation, RFC 9457 problems, correlation IDs, JSON logs, Actuator and Swagger.
- Security: fail-closed JWT resource server, issuer/signature/time/audience/subject checks,
  RBAC, development JWKS adapter and scope/separation-of-duties foundation contracts.
- PostgreSQL: V1 infrastructure-only Flyway migration; JPA validation, not automatic DDL.
- Versioned OpenAPI contract, generated Angular contract types and API conventions.
- Portable Docker/Compose files and GitHub Actions definitions. External pipeline execution is not claimed.
- README plus all 18 required docs, physical foundation dictionary and full future logical ER model.

## Executed verification ledger

| Command / check | Result |
|---|---|
| `pnpm --filter @workspace/api-spec run codegen` | Passed; generated types and workspace library check |
| `pnpm run typecheck` | Passed across all workspace packages, including Angular |
| `pnpm --filter @workspace/pmh-web run test` | 26 tests / 6 files passed, none failed |
| `pnpm --filter @workspace/pmh-web run build` | Production Angular build passed, output `dist/public` |
| `mvn -B -f backend/pom.xml verify` | 32 tests passed, 0 failures, 0 errors, 0 skipped; executable JAR packaged |
| `sh backend/dev-migrate.sh` | Applied V1 to development PostgreSQL `pmh`; no business tables |
| PostgreSQL integration tests | Fresh isolated schema migrated, re-run no-op, validation/constraints/FKs/deduplication passed; owned test schema cleaned |
| Native preview through shared ingress | Angular HTTP 200; platform status database UP, migrations=1; readiness UP |
| Anonymous context smoke | HTTP 401 Problem Detail with matching correlation ID, no fabricated identity |
| Published documentation | All 19 whitelisted documents returned HTTP 200 |
| Swagger exploration | Static authoritative contract and Swagger resources/configuration covered by passing integration test |
| Visual inspection | Desktop overview (1440×1000) and phone security page (402×874) rendered correctly; phone showed expected live 401 |

Frontend coverage includes API service/loading/errors, lazy routing, markdown escaping,
security component 401/403/200/error/retry states, reactive form validation and host-token
interceptor restrictions. Backend coverage includes ArchUnit, Mockito, actual signed RSA JWT
validation, fail-closed configuration, MockMvc security/validation/contract/Swagger checks and real PostgreSQL.

## Migration and API checkpoint

Applied migration: `V1__platform_foundation.sql`; physical tables `audit_event`,
`outbox_event`, `consumer_receipt`, plus Flyway history. No business seed data.
Implemented APIs: `/api/healthz`, `/api/v1/platform/status`, `/context`,
`/documentation/{name}`, `/diagnostics` under the platform prefix, Actuator health/metrics,
authoritative OpenAPI and Swagger exploration. No lending endpoint is implemented.

## Current failed tests / resolved findings

No local tests remain failing. During verification a test-fixture Mockito re-stub failed
because a default reject stub was invoked while replacing it; corrected to non-invoking stubbing.
Live smoke caught Swagger resources disabled with API-doc autoconfiguration; restored
Swagger with private generated introspection and static authoritative contract, with regression coverage.
Repackaging a JAR while it was serving broke deferred class loading; development now runs an
immutable runtime snapshot so Maven verification cannot overwrite the live artifact.
The initial managed launcher path was corrected to use package-relative execution.

## Outstanding external gates
- Docker image build and Compose startup cannot be executed in this environment.
- Enterprise OIDC tenant, real JWKS rotation and host-portal SSO not supplied.
- Independently deployed federation remotes are Phase 8, not implied by Angular lazy routes.
- Production infrastructure, TLS/at-rest encryption, HA, restore and bank security review remain future work.

## Exact next task
Run the checked-in Docker Compose smoke job on a Docker-capable runner and record its result.
Then configure/verify the approved enterprise OIDC identity adapter and agree on remaining
foundation deferrals. Only after the Phase 0 gate is closed may a separate Phase 1 request begin.

## Container verification preparation (2026-11-28)

Reviewed `compose.yaml`, both `infra/Dockerfile.*` files, `infra/nginx.conf` and
`.github/workflows/foundation.yml`. Compose orders PostgreSQL health, the explicit
Flyway job and API startup; Nginx serves Angular and forwards `/api/`. Both application
runtime images are configured for nonroot execution; PostgreSQL/API have no published ports.
These are configuration observations, not evidence of successful container execution.

The external smoke job now builds both images, explicitly migrates/validates/repeats
Flyway, checks readiness/status payloads, Angular deep-link serving, anonymous and
invalid-token rejection, correlation/security headers, foundation-only schema contents,
synthetic audit insert rollback, nonroot runtime users and internal-only DB/API ports.
Each run has an isolated project/volume and retains diagnostics before disposable cleanup.
Repository approved by the user: `https://github.com/gauravja1984/PMH`.
External run result: **pending — no Docker success is claimed yet**.
