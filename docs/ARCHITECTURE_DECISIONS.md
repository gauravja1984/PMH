# Architecture decision records

## ADR-001 — Modular monolith (accepted)
**Context:** Complex contractual domain with transactional consistency requirements.
**Decision:** Java 21 / Spring Boot, context-owned modules and inward dependencies.
**Consequence:** Simple operations now; explicit ports enable later extraction. No premature microservices.

## ADR-002 — Angular rather than React (accepted)
**Context:** Output registration supplied a React scaffold but the mandatory stack requires Angular.
**Decision:** User explicitly confirmed Angular. Replace the scaffold runtime with Angular standalone components.
**Consequence:** Angular CLI builds are authoritative; artifact metadata is only preview registration.
Use the existing pnpm workspace and lockfile to avoid conflicting package managers.

## ADR-003 — Flyway owns database DDL (accepted)
**Context:** Auditable versioned migrations and existing managed development PostgreSQL.
**Decision:** Reuse existing PostgreSQL through standard JDBC. Run Flyway explicitly for development.
Default/production startup never performs DDL. Hibernate validates only.
**Consequence:** On Replit-managed production, Publish owns schema application; do not run Flyway
automatically against that database. For independently hosted PostgreSQL, use a separately approved
release migration job. The same portable SQL is source of truth. Tests use a dedicated isolated schema.

## ADR-004 — Fail-closed resource server (accepted)
**Context:** No enterprise identity tenant supplied; insecure demo auth is inappropriate.
**Decision:** Spring Security OIDC JWT verification with issuer/audience/expiry validation.
Without configured issuer, reject all bearer tokens; keep only bounded public foundation endpoints.
Development JWT adapter uses an explicitly supplied development JWKS URI, not local passwords.
**Consequence:** No fake login; user context returns 401 until an IdP is configured.
Test-only signed-JWT fixtures verify the adapter without shipping an identity provider.

## ADR-005 — Native federation strategy (accepted, runtime acceptance deferred)
**Context:** Independently deployable Angular routes must work inside a host portal.
**Decision:** Angular-compatible Native Federation, shared singleton Angular/RxJS and versioned
host-context contracts. Phase 0 establishes route contracts; Phase 8 delivers feature remotes.
**Consequence:** Do not describe local lazy loading as verified remote loading. External host
compatibility and remote deployment remain explicit acceptance gates.

## ADR-006 — Portable Docker files, non-container preview (accepted)
**Context:** Container execution unavailable inside this development environment.
**Decision:** Provide Compose and Docker build recipes for local/CI execution, run Java/Angular/PostgreSQL
natively here. External CI validates real container startup.
**Consequence:** Docker execution remains unverified until a Docker-capable runner reports success.

## ADR-007 — Phase gate before business development (accepted)
**Context:** User explicitly requested Phase 0 only and verification first.
**Decision:** No master-data, covenant, document or configuration business modules in this delivery.
**Consequence:** Roadmap/status describe remaining work honestly, including blockers; Phase 1 needs a separate request.
