# Known issues and explicit limits

1. Docker engine remains unavailable here, but Docker builds and Compose startup passed
   externally on 2026-11-28. See DEVELOPMENT_STATUS.md for the tested revision and evidence.
2. Microsoft Entra integration is implemented but not verified against a live tenant.
   Current saved identifiers are placeholders, so sign-in is disabled and bearer requests
   fail closed. An administrator must supply real registrations/consent/test access.
   MSAL 5 requires the dedicated `/auth/redirect.html` SPA callback, not the root URL
   previously suggested. See ENTRA_SSO_SETUP.md; Phase 1 remains blocked.
3. Native Federation independent remote loading is not accepted merely because local routes lazy-load.
   Actual remotes and banking-host SSO are Phase 8.
4. No business functionality exists by design. No customer master records, financial metrics,
   rule execution, file storage, covenant tests, workflow or reports are claimed.
5. Audit/outbox tables and ports are infrastructure only. Append-only privileges, broker worker,
   delivery retries, DLQ, regulatory retention and complete business auditing are future work.
6. Production security/infrastructure sign-off, encryption, HA, performance, WCAG audit,
   penetration testing and restore rehearsal are not completed.
7. Initial template Express/Drizzle/React libraries remain unused scaffolding for compatibility.
   PMH uses Angular and Spring. The API workflow now launches Spring; do not separately launch legacy Express source on that API path.
8. Toolchain and base-image security patch levels need the bank's normal dependency review.
   No dependency/security scan or independent code review is claimed in this Phase 0 build.

See DEVELOPMENT_STATUS.md for actual executed checks and remaining foundation gates.
