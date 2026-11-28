# Security foundation and outstanding controls

## Implemented boundary

Spring Security stateless OAuth2 resource server. Without configured issuer **all bearer
tokens fail closed**. With `PMH_OIDC_ISSUER` (HTTPS) and `PMH_OIDC_AUDIENCE`, signature/JWKS,
issuer, expiry/not-before, audience and nonempty subject are validated.
Only public health/status, packaged development docs and API exploration are anonymous.
Swagger's bootstrap configuration is public; generated API introspection remains administrator-only.
Context requires a validated JWT; diagnostics/metrics require `PLATFORM_ADMIN`.
Unknown endpoints are protected by default. No local password store, session or fake login.

Security headers include nosniff, CSP/frame denial, referrer policy and HSTS on HTTPS.
Ingress must apply frontend CSP and TLS too. No wildcard credentialed CORS. API calls use
same-origin paths. CSRF is disabled ONLY because Authorization bearer tokens, not auth cookies,
are accepted and sessions are stateless. If a cookie/BFF session is introduced, add CSRF protection
before accepting that mode. Stateless bearer logout/revocation depends on IdP/token lifetimes;
no session management UI is claimed.

## Development adapter

Profile `dev-auth` requires explicit `PMH_DEV_JWKS_URI` and `PMH_OIDC_ISSUER` on loopback HTTP.
It accepts only cryptographically verified JWTs with the same issuer/audience/time checks.
A developer may point it at an external local OIDC fixture; no runtime key issuer or unsigned-token
shortcut is included. Combining dev/migrate/integration/dev-auth with prod/production is rejected.
Start explicitly with `java -jar backend/target/pmh-platform.jar --spring.profiles.active=dev,dev-auth`
after supplying the non-secret issuer/JWKS endpoint settings and normal secure DB configuration.
Unit fixtures generate ephemeral RSA keys in memory only. Controller tests use Spring Security
test support; JWT tests separately verify actual signatures and invalid issuer/audience/expiry.

## Authorization model for future phases

RBAC roles: RM, PM, REVIEWER, APPROVER, CONFIG_MAKER, CONFIG_CHECKER, AUDITOR,
PLATFORM_ADMIN. Platform admin does not automatically grant access to all lending records.
Apply AND of active portfolio and business-line grants in repository queries, then object-level
ownership/operation checks. Scope value object and maker/checker predicate are tested foundation
contracts, not a claim that future modules already enforce access.
Maker and checker must be different immutable subjects; administration must not bypass contractual approval.

## Data protection and audit

Prepared SQL/JPA binding, Bean Validation, no raw SQL concatenation with user input,
allowlisted document keys, sanitized correlation identifiers and generic error messages.
No tokens/passwords/connection URLs/request bodies in application logs. Sensitive financial
audit diffs require field classification/redaction and retention design in the business phases.
Audit API is not exposed; append-only DB privileges/central immutable evidence remain operational gates.
Files need antivirus/type/size/quarantine checks, authorized downloads and DMS encryption in Phase 3.

## Production adoption gates

Approved IdP, PKCE host integration, TLS ingress/certificates, secure headers/CSP,
vault-managed credentials, non-owner application DB role, encryption at rest, key rotation,
tenant/data-scope penetration tests, audit retention/WORM, dependency patching, rate limits,
monitoring/alerting, incident response, HA and demonstrated RPO/RTO.
Public architecture documentation and Swagger must be removed or authenticated before bank deployment.
This foundation is not production certified.
