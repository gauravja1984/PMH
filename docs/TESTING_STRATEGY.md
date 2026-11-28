# Verification strategy

## Entra integration regressions

Backend tests validate configuration gating and actual RSA-signed synthetic v2 tokens:
tenant, authorized frontend, API audience, delegated scope, issuer, expiry/not-before and
signature. They reject Graph/frontend-ID/app-only token shapes and prevent the local
fixture profile from overriding Entra configuration. MockMvc confirms public no-store
configuration, protected context and administrator authority checks.

Angular tests cover disabled placeholders, popup cancellation, memory-cache configuration,
silent renewal, stop-on-renewal-failure, sign-out/cache clearing, renewal/sign-out races,
configuration retry and separate anonymous/authenticated/admin evidence rendering.
Mocked MSAL responses are test-only and are never a production authentication adapter.
These tests do not verify an actual Entra tenant, real MFA, host SSO or Microsoft key rollover.
Follow ENTRA_SSO_SETUP.md for the required external acceptance evidence.

## Phase 0 repeatable checks

```sh
pnpm --filter @workspace/api-spec run codegen
pnpm --filter @workspace/pmh-web run typecheck
pnpm --filter @workspace/pmh-web run test
pnpm --filter @workspace/pmh-web run build
mvn -B -f backend/pom.xml verify
sh backend/dev-migrate.sh
```

Backend tests require real PostgreSQL through `DATABASE_URL` (workspace) or
`PMH_TEST_JDBC_URL`, `PMH_DB_USERNAME`, `PMH_DB_PASSWORD`. They do not silently switch to
H2 or skip on missing database. Every run creates a unique `pmh_test_*` schema, migrates it,
validates JPA, verifies constraints/idempotency and removes only that owned test schema.
Do not point development/test launchers at production credentials.

JUnit/Mockito cover live probes and dependency failures. ArchUnit enforces inward
domain/application dependencies. Real RSA signatures cover expiry, wrong issuer,
wrong audience, malformed token and wrong signing key. MockMvc checks anonymous 401,
low-privilege 403, authorized validation, invalid request 400, whitelist 404, correlation,
headers, health/readiness, private metrics and no unimplemented business success.
JWT cryptographic tests and controller test identities are intentionally distinct test layers.

PostgreSQL tests verify repeat migration no-op, Flyway validation, negative-attempt
check, foreign keys, consumer deduplication and ON DELETE RESTRICT. Business data
constraints belong to their own future phase tests.
Angular tests cover actual foundation components/services/routing/error states.
No first-build browser E2E or independent code review has been run or claimed.

## External environment checks

Docker build + Compose smoke run on a Docker-capable CI runner. Local recipes alone
are not verification. Real enterprise IdP discovery/JWKS rotation, standalone/portal SSO,
and actual separately deployed remotes require integration infrastructure.
Record exact executed results in DEVELOPMENT_STATUS.md; never turn a pending gate green.

## Future business acceptance matrix

Phases 1–8 must automate: Mid-Market relationship; borrower; multiple facilities;
rule evaluation; recurring obligations; secure upload/review; quarterly tests;
ratios; breach; trigger/exception; waiver; changed rule with history; facility
amendment; conflicts; portfolio authorization; REST integration; real remote loading.
Phase 9 adds Playwright across complete workflows, performance, WCAG, security and restore tests.
