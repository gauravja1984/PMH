# Microsoft Entra SSO administrator handoff

## Status and scope

The application integration is implemented, but real tenant verification is not complete.
The saved development configuration contains placeholder labels, not Entra registration IDs.
Consequently sign-in remains disabled, bearer access fails closed and Phase 1 remains gated.
No directory account, tenant, application registration or permission is created automatically.
Do not provide passwords, tokens or client secrets to the Agent.

## Required registrations

Use your approved Microsoft Entra workforce tenant and separate single-tenant registrations.
The implementation currently targets the Microsoft public cloud; sovereign-cloud authorities
require a separately reviewed change, not an arbitrary configurable authentication host.

### PMH API

1. Register an application for accounts in this organizational directory only.
2. Record its Application (client) ID and Directory (tenant) ID.
3. In **Expose an API**, set `api://<API-client-ID>` as the Application ID URI.
4. Create the delegated scope `access_as_user`, with administrator consent.
5. In the Microsoft Graph-format manifest, set `api.requestedAccessTokenVersion` to `2`.
6. In **App roles**, create an enabled `PLATFORM_ADMIN` role for Users/Groups. This
   is a PMH application authority, not an Entra directory administrator role.
7. For the non-admin test identity, create/use the `AUDITOR` app role.
   This does not imply any Phase 1 business authorization has been implemented.

### PMH Web

1. Register a separate single-tenant application in the same directory.
2. Choose the **Single-page application** platform.
3. Open PMH's Security page. Copy the exact callback URI shown there, ending in
   `/auth/redirect.html`, into the SPA redirect URI list.
4. This **replaces the root callback suggested before implementation**. MSAL Browser 5
   requires a standalone response bridge; the callback must not bootstrap Angular.
5. Leave implicit grant disabled. The official library uses authorization code with PKCE.
6. Add the PMH API delegated `access_as_user` permission under **API permissions → My APIs**.
7. Grant administrator consent according to your organization's policy.
8. Do not create a browser client secret. PMH does not need Microsoft Graph permissions.

## Test identities

Authorize two approved test identities according to tenant assignment policy:
one with the API enterprise application's `PLATFORM_ADMIN` role, and one with only `AUDITOR`.
Both need permission to use the frontend and delegated API scope. Apply the normal
organization MFA/Conditional Access policies. Do not weaken them to make tests pass.
Users enter their credentials only on Microsoft's sign-in page.

## Settings to return

| Setting | Real value required |
|---|---|
| PMH_ENTRA_TENANT_ID | Directory tenant GUID |
| PMH_ENTRA_SPA_CLIENT_ID | PMH Web application client GUID |
| PMH_ENTRA_API_CLIENT_ID | PMH API application client GUID |
| PMH_ENTRA_API_SCOPE | `api://<API-client-ID>/access_as_user` |

These are non-secret identifiers. The three GUIDs must not be symbolic labels or all-zero values.
The full delegated scope must target this API, not Graph, `.default` or an unrelated API.
Use the workspace environment settings, not checked-in source, for their values.
The API derives issuer, audience and Microsoft JWKS URI from the validated identifiers.
Entra configuration takes precedence over generic OIDC settings. Partial/invalid settings
do not fall back to a less restricted issuer. The `dev-auth` profile is incompatible.

After saving, restart the API, then reload the Security page's configuration.
`READY` and `ENTRA_CONFIGURED_UNVERIFIED` mean syntactically configured, not accepted.
An unreachable/nonexistent tenant will still fail sign-in; GUID format checks cannot prove ownership.

## Acceptance evidence required

Run from the standalone PMH preview tab. Embedded-browser storage/popup restrictions can
prevent Entra communication even when the registrations are correct.

1. Anonymous context request receives 401, including while a different check is signed in.
2. Sign in through Microsoft using an approved ordinary user and complete MFA.
3. The signed-in API context succeeds and returns only server-derived subject/authorities.
4. Admin-boundary check returns 403 for the ordinary user and 200 for the approved admin.
   The diagnostics endpoint only validates/echoes a label; it writes no business data.
5. Wrong tenant/audience/client, expired/forged tokens, missing delegated scope and frontend
   ID tokens cannot access the API. Local signed-fixture regressions cover these validators;
   do not paste real tokens into chat, URLs, logs or screenshots to perform tests.
6. Verify silent renewal and explicit reauthentication handling when interaction is needed.
7. Verify sign-out locally and at Microsoft. Reload must not restore a persisted token.
8. Record real signing-key refresh/rollover evidence under the enterprise verification procedure.
   Microsoft manages its signing keys; do not claim an observed rollover from a synthetic unit test.
9. Review remaining foundation deferrals and explicitly approve closure before Phase 1 starts.

## References

- https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-expose-web-apis
- https://learn.microsoft.com/en-us/entra/identity-platform/quickstart-configure-app-access-web-apis
- https://learn.microsoft.com/en-us/entra/identity-platform/howto-add-app-roles-in-apps
- https://learn.microsoft.com/en-us/entra/identity-platform/reference-microsoft-graph-app-manifest
- https://learn.microsoft.com/en-us/entra/msal/javascript/browser/v4-migration
