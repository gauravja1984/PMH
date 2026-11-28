# Angular and micro frontend strategy

## Present foundation

Angular standalone shell with lazy route boundaries and centralized API configuration,
errors and identity context. This is an actual Angular application, not React embedded
around Angular. Design tokens/component examples provide the future shared visual language.
Local lazy loading is **not** evidence of independently deployed federation.

## Target topology

Native Federation is the Angular-compatible equivalent selected for future independently
deployable routes. Shell supplies navigation, OIDC/PKCE adapter, user and authorization
context, notifications and API configuration. Remotes: relationship, documents,
covenants, triggers/exceptions, portfolio, Configuration Studio.
Do not build these business remotes in Phase 0. Implement and test real separate-origin
host/remote loading during Phase 8.

## Host contract v1

```ts
interface PmhHostContext {
  contractVersion: 1;
  apiBaseUrl: string;
  subject: string;                 // identity reference; never a role assertion trusted by API
  portfolioIds: readonly string[];
  businessLines: readonly string[];
  relationshipId?: string;
  borrowerId?: string;
  facilityId?: string;
  navigate: (relativePath: string) => void;
  acquireAccessToken: () => Promise<string>; // short-lived, memory only
  notify: (message: string, severity: 'info'|'warning'|'error') => void;
}
```

Context is version-negotiated and schema-validated. Backend revalidates every token
and data scope; frontend context is not an authorization source. Event envelopes carry
version, type, event ID and correlation ID; no token broadcast through CustomEvents.

## Integration and deployment rules

- Shared Angular/core/common/router and RxJS singletons with compatible strict versions.
- Each remote exposes route arrays, not shell internals or cross-remote private services.
- Runtime manifest is environment-specific, trusted/allowlisted, not an arbitrary user URL.
- Host establishes publicPath/base href and deep-link contracts.
- Remote-unavailable fallback is explicit; never silently show stale financial results.
- Independently load and test host/remote bundles, CSP, CORS and version mismatches.
- No iframe primary strategy. Legacy fallback requires approved frame-ancestors,
  exact postMessage origin validation and no bearer-token messages.

Future deep links use `/relationships/:id`, `/borrowers/:id`, `/facilities/:id` and
feature record paths once those phases exist; unsupported paths currently return a clear not-found screen.
