# API integration guide

1. Use HTTPS and the supplied OpenAPI contract; never send identity in query parameters.
2. For Entra, obtain a delegated API access token for the API registration's client GUID,
   requesting `PMH_ENTRA_API_SCOPE` from the authorized frontend. `pmh-api` is only the
   generic OIDC fallback audience when no Entra settings are supplied.
3. Send `Authorization: Bearer <access-token>` and optionally `X-Correlation-ID`.
4. Treat 401 as missing/invalid/expired identity and 403 as insufficient privilege.
5. Never persist bearer tokens in localStorage, log them or place them in URLs.

```sh
# Public foundation checks, no credentials required:
curl -i http://localhost:80/api/v1/platform/status
curl -i http://localhost:80/api/actuator/health/readiness
curl -i http://localhost:80/api/v1/platform/context
# The last request MUST return 401 until real authentication is supplied.
```

External local Docker ingress is `http://localhost:8088`; the same paths apply.
Interactive OpenAPI viewer is `/api/swagger-ui.html`; it does not issue access tokens.
Production must approve API documentation exposure separately.

Default server accepts no identity headers, self-declared roles or unsigned tokens.
JWT role claim is `roles: ["PLATFORM_ADMIN", ...]`; authorities get `ROLE_` prefix.
Future service accounts need distinct client credentials, scopes and delegated-data rules.
Browser SSO belongs to an OIDC Authorization Code + PKCE adapter, not password forms.
Actual bank IdP/PKCE redirect integration is not configured in Phase 0.

Retries: only safe reads by default, bounded exponential backoff and jitter. Respect
rate limits when added. Idempotent mutation contracts must precede automatic retries.
Webhook signing/origin/replay checks and broker adapters are future integration work.
