# Current development status

## Scope lock
Phase 0 only. Phase 1 has NOT started. No business modules or lending data have been created.

## Current outcome

### Latest increment: Microsoft Entra integration

Implemented Angular MSAL Browser 5 popup sign-in with memory-only token cache,
silent renewal, explicit reauthentication errors, local/provider sign-out and a
standalone response bridge. The Security page separately checks deliberately anonymous
access, authenticated API context and the PLATFORM_ADMIN diagnostics boundary.

Added public, no-store runtime configuration and pinned Spring token validation to
the Microsoft tenant, v2 issuer, API audience, authorized frontend and delegated scope,
in addition to existing signature/time/subject and role checks.
Placeholder or partial settings explicitly disable sign-in and reject bearer tokens;
they do not trigger a generic OIDC fallback or invented development identity.

Latest executed local checks:
- Angular: **38 tests / 7 files passed**, production build passed, all three callback
  assets included in the production output.
- Java: **51 tests passed**, zero failures/errors/skips; Maven verify and JAR packaging passed.
- OpenAPI code generation and full workspace TypeScript checks passed.
- Aligned the canvas sandbox's Vite patch dependency to resolve incompatible plugin peer types
  found by the full-workspace check. No application framework or canvas UI was replaced.

**External identity acceptance remains OPEN.** Saved development Entra settings are
placeholder labels, not real registration identifiers. Administrator-issued settings,
consent and approved test access are needed to verify actual sign-in, both role cases,
renewal, provider sign-out and Microsoft key rollover. See ENTRA_SSO_SETUP.md.
The required SPA callback now ends in `/auth/redirect.html`, replacing the earlier root-URI suggestion.
Phase 1 has not started. No lending records, business tables or business migrations were added.
This increment has not been reverified on an external Docker runner; historical container,
persistence and restore evidence below applies to its explicitly recorded revisions.

### Original foundation outcome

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

## Original foundation verification ledger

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
- Docker gate resolved on disposable external runners; execution evidence is recorded below.
- Enterprise OIDC tenant, real JWKS rotation and host-portal SSO not supplied.
- Independently deployed federation remotes are Phase 8, not implied by Angular lazy routes.
- Production infrastructure, TLS/at-rest encryption, HA, restore and bank security review remain future work.

## Exact next task
Have the Entra administrator supply real registrations, consent and approved test access;
register the standalone callback shown on Security. Restart the API and verify real sign-in,
both authority cases and the remaining external identity checks. Agree on remaining foundation
deferrals explicitly. Phase 1 remains paused under the user's SSO-first decision.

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

### Persistence across container restart and recreation (2026-11-28)

- [Passing external GitHub Actions run](https://github.com/gauravja1984/PMH/actions/runs/46117878098),
  tested revision `e328910146bc656330e7b90e66a35ca12c991cfa`,
  **06:42:53–06:44:55 UTC** on the disposable Ubuntu runner
  (Compose v5.1.3). Both `verify` and `compose-smoke` concluded **success**.
  The tested revision uses the same application/container sources as this workspace;
  this ledger entry is documentation-only and follows the tested revision.
- The existing fresh-start/schema/rollback checks passed before committing exactly
  one synthetic record in each of `audit_event`, `outbox_event` and
  `consumer_receipt`, with the receipt referencing the synthetic outbox event.
  Fixtures are CI-only SQL, not application seeds or Flyway migrations.

| Persistence check | Actual external evidence |
|---|---|
| Existing-container restart | Stopped application services, restarted PostgreSQL, waited for database health, then started API/web and waited for readiness. At **06:44:30 UTC**, all three service IDs were unchanged and their start timestamps had changed. |
| Container recreation | Stopped web/API/database and force-recreated them in database-first order without deleting storage. At **06:44:51 UTC**, all three service IDs differed from baseline. |
| Committed records | Baseline, restart and recreation JSON snapshots matched exactly across all columns of all three infrastructure tables, including UUIDs, payloads, timestamps and receipt linkage; each table retained exactly one row. |
| Flyway history | Full ordered history snapshots matched, including checksums, installation timestamps and success flags. Explicit `validate` passed and repeat `migrate` reported no migration necessary after each lifecycle change; platform migration count remained 1. |
| Volume retention | Database mount name and volume creation timestamp matched baseline after both changes; volume project ownership was asserted. Storage was removed only in final cleanup. |
| Application recovery | Readiness `UP`, database `UP`, `PHASE_0`, migrations `1`, `UNCONFIGURED_FAIL_CLOSED` and business modules `false` passed at initial startup and after both lifecycle changes. |
| Cleanup | At **06:44:52 UTC**, cleanup verified no containers, volumes or networks remained with this run's project label. Diagnostics were captured before deletion; artifact upload succeeded. |

Evidence:
- [Compose persistence evidence](https://github.com/gauravja1984/PMH/actions/runs/46117878098/artifacts/15252117945)
  (`compose-evidence-46117878098-1`, 14-day retention;
  ZIP SHA-256 `69fecaecdf520f0c79ff279ecb445d2c917fd8d0fc250b7b916eca5d27b0cd47`).
  Includes `verification.log`, `baseline-data.json`, `restart-data.json`,
  `recreate-data.json`, per-stage container IDs/start timestamps and volume
  identities, readiness/status responses, pre-cleanup diagnostics and `cleanup.log`.
- [External Compose job log](https://github.com/gauravja1984/PMH/actions/runs/46117878098/job/140895647895).
- [Backend test reports](https://github.com/gauravja1984/PMH/actions/runs/46117878098/artifacts/15251838409);
  the unchanged foundation verification job also passed contract drift, Angular
  typecheck/tests/build and Maven verification.
- Local checks: `bash -n infra/verify-compose.sh`, `git diff --check`, and rejection
  of missing disposable project/password settings passed.

Safety: the suite requires a unique `pmh-ci-*` project and refuses existing
containers, volumes or networks before arming cleanup. It uses only the checked-in
Compose file and its isolated PostgreSQL service; no production or development
database is accessed. An exit/signal handler captures diagnostics and removes owned
resources even on assertion failure; the workflow retains an always-run,
ownership-marker-guarded cleanup retry and evidence upload.

This verifies orderly restart/recreation persistence, not backup/restore, abrupt
crash durability, high availability or production readiness. Phase 0 remains in
effect; no business modules or production changes were introduced.

### Separate-volume backup and restore rehearsal (2026-11-28)

The separate backup/restore check is now **externally verified**. The preceding
restart/recreation checks still prove only same-volume persistence; this rehearsal
recovers the saved infrastructure data from an archive into different storage.

- [Passing external GitHub Actions run](https://github.com/gauravja1984/PMH/actions/runs/46118574890),
  tested revision `baa2e1237ec82d29e1953fe4f9beb618990b92c7`,
  **06:52:01–06:54:20 UTC** on the disposable Ubuntu runner.
  Both `verify` and `compose-smoke` concluded **success**. All runtime,
  migration, fixture, script and workflow sources used by this rehearsal match
  this workspace. This evidence entry and agent guidance follow the tested revision
  and are not claimed to have been in the tested images.
- The earlier rehearsal also passed in
  [run 46118431813](https://github.com/gauravja1984/PMH/actions/runs/46118431813).
  The final run above additionally checks that Docker query errors cannot
  authorize cleanup or be mistaken for an empty resource list.

| Recovery check | Actual external evidence |
|---|---|
| Saved records | Committed one synthetic row in each of `audit_event`, `outbox_event` and `consumer_receipt`; all baseline/restart/recreation assertions passed before backup. No business data was used. |
| Backup | Quiesced API/web, captured the complete database with PostgreSQL `pg_dump --format=custom --no-owner --no-acl`, retained the archive and its table of contents, and verified its SHA-256 before restore. |
| Source independence | Stopped the source PostgreSQL container before starting the restore target; the restore reads only the retained archive, not the source database or source volume. |
| Different owned storage | Source `pmh-ci-46118574890-1_pmh_pgdata`, created **06:52:50 UTC**; target `pmh-ci-46118574890-1-restore_pmh_pgdata`, created **06:54:06 UTC**. Names differ and target project ownership was asserted. Target had **0** non-system tables before restore; no migrations or seeds ran there before recovery. |
| Restore | `pg_restore --exit-on-error --single-transaction --no-owner --no-acl` completed successfully against the target's isolated PostgreSQL service. |
| Complete comparison | Source, restored and post-Flyway JSON snapshots matched exactly across every column of all three infrastructure tables and the entire ordered Flyway history, including schema-creation history, V1, checksums, timestamps and success flags. |
| Migration compatibility | Target `validate` passed and repeat `migrate` left every record and history row unchanged. The restored snapshot was captured both before and after these commands. |
| Safety regression checks | All **9** local and external fake-Docker tests passed: invalid configuration, existing source/target resources, unlabelled name collisions, absent/mismatched ownership markers, unowned volume/network refusal, Docker query failure, partial cleanup failure and EXIT cleanup of both projects after build failure. These tests never contact Docker or a database. |
| Cleanup and diagnostics | Both owned projects' containers, networks and database volumes were removed and absence checked. Both ownership markers were removed. Source/target diagnostics, separate cleanup logs, dump, checksum, snapshots, safety-test output and verification log were uploaded successfully. |
| Unchanged foundation | The external foundation job also passed contract generation/drift, Angular typecheck/tests/build and Maven verification. No runtime application changes were required. |

Evidence:
- [Backup/restore evidence archive](https://github.com/gauravja1984/PMH/actions/runs/46118574890/artifacts/15252951393)
  (`compose-evidence-46118574890-1`, retained 14 days;
  ZIP SHA-256 `14350c483cb3ad2629021e3cbbaaf968e74dc02ab8921475124feb7421512fb7`).
  The retained synthetic PostgreSQL archive is `infrastructure.dump`, SHA-256
  `7e865a4be8cd4bf926fd96f1639c3480243fd41bb85ceb6ba044fe81762ce1c1`.
  Downloaded evidence was independently checked for archive checksum, exact JSON
  equality, both successful cleanup logs and absence of ownership markers.
- [External Compose job log](https://github.com/gauravja1984/PMH/actions/runs/46118574890/job/140897789390).
- [Backend test reports](https://github.com/gauravja1984/PMH/actions/runs/46118574890/artifacts/15252792290).
- Local `bash -n infra/verify-compose.sh infra/cleanup-compose.sh`,
  `python3 infra/test-compose-safety.py` and `git diff --check` passed.

Safety: both unique `pmh-ci-*` projects are checked for existing labelled resources
and exact-name volume/network collisions before cleanup is armed. An EXIT/signal
handler attempts both owned cleanups even if one fails; the workflow always retries
remaining marker-authorized cleanups and retains evidence. The shared cleanup helper
refuses unowned volumes/networks and fails closed when resource ownership cannot be
queried. All database commands execute inside the explicitly selected disposable
Compose service; no production or development database was accessed.

This is a synthetic, logical PostgreSQL backup/restore rehearsal, not production
backup operations, point-in-time recovery, crash-durability, HA, recovery-time
certification or bank readiness. The production restore and identity gates remain
open. No application publication or business modules were introduced.
