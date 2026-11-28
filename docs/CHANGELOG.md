# Changelog

## Entra foundation integration

- Added validated Entra runtime configuration and explicit disabled/invalid/ready states.
- Added Angular MSAL 5 popup sign-in, memory-only token cache, silent renewal, local/provider
  sign-out and separate authenticated-context/admin-boundary checks.
- Added a standalone response bridge: register `/auth/redirect.html` as the SPA redirect URI.
- Pinned API validation to the configured tenant, API audience, frontend, delegated scope
  and v2 access tokens; retained server-side roles and fail-closed behavior.
- Added configuration, signed-token and frontend regression tests and administrator guidance.
- No live tenant acceptance or Phase 1 implementation is claimed.

## Phase 0 foundation

- Established commercial-lending bounded contexts, clean dependency direction and phased acceptance gates.
- Selected Angular explicitly per user confirmation and retained Java/Spring/PostgreSQL requirements.
- Added versioned foundation API, fail-closed JWT security, validation/problems/correlation and health/metrics.
- Added infrastructure-only Flyway migration and real PostgreSQL tests.
- Added documentation, portable Docker development recipes and CI verification definition.
- Verified API/web Docker builds, explicit Flyway migration and Compose readiness/security
  checks on an external GitHub Actions runner; pinned pnpm 10.26.1 after the first
  container build exposed Corepack selecting an incompatible major version.
- Added disposable-run isolation, schema/runtime checks and retained failure/success diagnostics.
- No business modules started. Verification outcomes are recorded separately in DEVELOPMENT_STATUS.md.
