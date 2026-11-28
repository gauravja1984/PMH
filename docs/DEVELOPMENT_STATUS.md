# Current development status

## Scope lock
Phase 0 only. Phase 1 has NOT started. No business modules or lending data have been created.

## Current outcome

Native development foundation implemented and locally verified on 2026-11-28.
Docker image builds and Compose smoke checks also passed on an external GitHub
Actions runner on 2026-11-28; evidence is recorded below.
**Docker container gate is CLOSED. Overall Phase 0 exit gate remains OPEN**
for the remaining enterprise identity/infrastructure checks below.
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
- Portable Docker/Compose files and GitHub Actions verification, including an actual
  passing external image-build/migration/Compose run.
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
| External GitHub Actions foundation job | Passed contract generation/drift, Angular typecheck, 26 tests / 6 files, production build and Maven verification (32 tests, none skipped) |
| External Docker image builds and Compose smoke | Passed on Ubuntu linux/amd64, Docker 29.4.2 / Compose v5.1.3; see revision and run evidence below |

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
- Docker gate resolved externally; Docker still cannot execute inside this development environment.
- Enterprise OIDC tenant, real JWKS rotation and host-portal SSO not supplied.
- Independently deployed federation remotes are Phase 8, not implied by Angular lazy routes.
- Production infrastructure, TLS/at-rest encryption, HA, restore and bank security review remain future work.

## Exact next task
Configure/verify the approved enterprise OIDC identity adapter and agree on remaining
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
External run result: **PASSED**, as recorded in the execution ledger below.

### External execution ledger

- [Initial GitHub Actions run](https://github.com/gauravja1984/PMH/actions/runs/46116863122),
  revision `7abb3f901e5346622cad462754d955300f8f19ec`, on 2026-11-28:
  foundation verification job **passed** (contract generation/drift, Angular typecheck,
  tests/build and Maven verification). Compose job **failed during web image build**:
  unpinned Corepack selected pnpm 12.23.0, which rejected the pnpm 10 lockfile.
  Compose diagnostics were retained and disposable cleanup passed.
- Correction: pinned pnpm 10.26.1 in the web Docker build and CI setup. The lockfile
  remains frozen; no dependency or supply-chain checks were disabled.
- [Passing GitHub Actions run](https://github.com/gauravja1984/PMH/actions/runs/46117068689),
  revision `8892a9263a11be65e19d31b8b414de45ede7b1f5`,
  2026-11-28 **06:32:20–06:33:41 UTC**. Both `verify` and `compose-smoke` concluded
  **success** on the external Ubuntu runner. This revision contains the complete
  tested runtime/container configuration; subsequent documentation-only changes
  record this result and are not represented as having been in the tested images.

| Container check | Actual external evidence |
|---|---|
| API / web image builds | Both completed; linux/amd64 image IDs `98ad1c82eb33` / `4b76867ead29` |
| Database | Fresh `postgres:17-alpine` volume, no host port, healthy |
| Explicit Flyway | `migrate` applied V1, `validate` passed, repeat `migrate` reported no migration necessary; Compose migration service exited 0 |
| History/schema | Exactly one successful versioned V1; only `audit_event`, `outbox_event`, `consumer_receipt`, `flyway_schema_history` |
| Readiness / status | HTTP success; readiness `UP`, database `UP`, migrations `1`, phase `PHASE_0`, security `UNCONFIGURED_FAIL_CLOSED`, business modules `false` |
| Angular ingress | Root and `/security` deep link returned the Angular shell through Nginx |
| Authentication boundary | Anonymous and synthetic-invalid bearer requests returned HTTP 401 Problem Details with matching correlation IDs and security headers |
| Synthetic data safety | Infrastructure tables initially empty; synthetic audit insert rolled back; final audit row count 0; no customer/lending data used |
| Runtime users | API UID 100 and web UID 101, both nonroot |
| Network exposure | DB/API port bindings empty; only web published on host port 8088 |
| Cleanup | All four disposable containers, project network and owned database volume removed successfully |

Evidence:
- [Compose logs, HTTP payloads/headers and service state](https://github.com/gauravja1984/PMH/actions/runs/46117068689/artifacts/15251932152)
  (`compose-evidence-46117068689-1`, retained 14 days;
  ZIP SHA-256 `3e48160966e35fe59373ccd93d44c9e220b150cf3b4ef70836e753f9f77e788f`).
- [Backend test reports](https://github.com/gauravja1984/PMH/actions/runs/46117068689/artifacts/15252277506).
- Full job logs are linked from the passing run; this ledger preserves the observed
  outcome beyond the artifact retention period.

### Final source verification

After aligning the overview, shell badge, roadmap gate and known-issues text with
the recorded result, the complete source was verified again:
- [Final passing external run](https://github.com/gauravja1984/PMH/actions/runs/46117420024),
  tested revision `dc1b37f2d521cde2469f47151afc3173521ea9c9`,
  2026-11-28 **06:36:53–06:38:15 UTC**.
- Both `verify` and `compose-smoke` passed, including the image builds and all
  migration/readiness/status/security/schema/runtime assertions above.
  The disposable database volume was removed at 06:38:12 UTC.
- [Final Compose evidence](https://github.com/gauravja1984/PMH/actions/runs/46117420024/artifacts/15252018911),
  ZIP SHA-256 `65f93927afee1cb0e4f4c83d85ea25aa9d7663b1f87b5c6c1a1c2faf19f36278`
  (14-day retention).
- [Final backend test reports](https://github.com/gauravja1984/PMH/actions/runs/46117420024/artifacts/15252715382).
- Native preview restarted successfully; visual inspection confirmed the external
  verification label and live API status without browser errors.
- This final ledger addition is documentation-only and follows the tested revision.

This closes only the container gate. It does not verify an enterprise issuer, real JWKS
rotation, authenticated host-portal SSO, production infrastructure or bank readiness.
No application publication, production migration or Phase 1/business implementation occurred.
