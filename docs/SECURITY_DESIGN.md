# Security foundation and outstanding controls

## Microsoft Entra integration

Microsoft Entra ID is the selected enterprise identity provider. Angular uses official
MSAL Browser 5, authorization code/PKCE and interactive popups. Access/ID/refresh token
cache is memory-only, not localStorage. MSAL manages its own transient transaction state.
Reloading the application requires sign-in again. Runtime configuration comes from the
public, no-store `/api/v1/platform/auth-configuration` endpoint, never a frontend secret.
See ENTRA_SSO_SETUP.md for administrator steps and the dedicated response-bridge callback.

All four `PMH_ENTRA_*` settings must be valid. Placeholder/partial values disable the
UI and reject all bearer tokens, even when generic legacy OIDC settings are present.
Valid configuration is labelled **configured, unverified**, not accepted SSO.
The API pins the Microsoft tenant issuer and JWKS host, validates RS256 signature,
audience (API application client GUID), time and subject, and requires matching `tid`,
`ver=2.0`, `azp` (frontend registration) and the delegated `scp` permission.
Graph tokens, frontend ID tokens and app-only tokens are not API access tokens.
Existing `roles` mapping and `PLATFORM_ADMIN` method checks remain server-enforced.
Do not combine Entra settings with the local `dev-auth` fixture profile.

Silent token acquisition failure stops the outgoing API request and requires renewed
sign-in; it never silently downgrades a protected request to anonymous. Sign-out clears
the local identity immediately, then attempts Microsoft sign-out and clears the SDK cache.
Already-issued bearer tokens remain subject to their expiration/provider revocation behavior;
local sign-out is not proof of immediate server-side token revocation.
The security page checks anonymous refusal separately using an interceptor-free client.
SDK sign-in alone is not server acceptance: authenticated context and admin-boundary
checks are separately displayed, without exposing tokens. No business records are written.

Live tenant login, authorized/ordinary user cases, expiry/renewal, provider sign-out,
host-portal integration and real Microsoft signing-key rollover remain acceptance gates.
Synthetic signed-token and mocked SDK tests do not close those external gates.

## Implemented generic boundary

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
