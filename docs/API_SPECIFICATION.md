# API conventions and implemented surface

Authoritative contract: `lib/api-spec/openapi.yaml` (OpenAPI 3.1).
Interactive viewer: `/api/swagger-ui.html`. Contract download: `/api/openapi.yaml`.
Swagger's bootstrap configuration is public; its generated introspection endpoint
`/api/v3/api-docs` is administrator-only and is not the authoritative contract.
Java records/Bean Validation and MapStruct separate wire types from domain objects.
Regenerate clients with `pnpm --filter @workspace/api-spec run codegen` after changes.
Angular consumes generated contract types through its HttpClient adapter; the template
React client is generated for workspace compatibility, not used by PMH.

## Phase 0 implemented endpoints

| Method / path | Purpose and response | Authorization / errors |
|---|---|---|
| GET /api/healthz | Process liveness `{status:"ok"}` (not database health) | public, 200 |
| GET /api/actuator/health/readiness | Readiness including PostgreSQL | public, 200/503, details hidden |
| GET /api/v1/platform/status | Live JDBC probe, successful Flyway migration count, phase and configured security mode | public foundation metadata, 200/503 |
| GET /api/v1/platform/auth-configuration | Public Entra provider/state/enabled/client/authority/scope and setup errors; no secrets or tokens; no-store | public configuration, 200 |
| GET /api/v1/platform/context | Validated subject and authorities; no simulated identity | bearer JWT, 200/401 |
| GET /api/v1/platform/documentation/{name} | Whitelisted packaged documentation text, not arbitrary filesystem reads | public development documentation, 200/404 |
| POST /api/v1/platform/diagnostics | Validate/echo `{label:string}`; no persistence/business operation | PLATFORM_ADMIN, 200/400/401/403 |
| GET /api/actuator/metrics | Operational measurements | PLATFORM_ADMIN, 200/401/403 |

Diagnostic label is required, nonblank and <=80 characters. JSON parse errors and validation
errors return 400 without echoing sensitive input. Unknown documentation keys return 404.
Public documentation is for this development foundation; production must restrict or omit it.

## Response standards

Success uses typed JSON records, not entity graphs or inconsistent success wrappers.
All errors use RFC 9457 `application/problem+json`:
`{type,title,status,detail,instance,correlationId}`. Do not disclose SQL, stack traces or tokens.
`X-Correlation-ID` accepts `[A-Za-z0-9_-]{1,64}`, otherwise generates a UUID.
Correlation is returned in headers, included in errors and structured log context.

## Future business endpoint conventions (design only)

Prefix `/api/v1/`; collections `{items:[],page:0,size:25,totalElements:0,totalPages:0}`.
Size 1–100, stable id tie-breaker, allowlisted sort fields; reject invalid filters.
All collections and aggregates must apply both business-line and portfolio scope in SQL.
POST creation 201/Location; PUT updates 200; conflicts/stale versions 409; missing 404;
semantic validation 422 only when explicitly contracted; authentication 401, authorization 403.
PUT requests carry version and mutations enforce optimistic locking. UUID path IDs validated.
Financial decimal values use decimal strings on the wire to avoid JavaScript float loss.

Consequential generation/event POSTs require an `Idempotency-Key` bounded to authenticated
caller+operation; store request hash and original result transactionally. Same key/different
payload =409. No retry semantics are claimed for Phase 0 read-only foundation.
No business endpoint is stubbed as a successful empty response.
