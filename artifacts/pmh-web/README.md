# @workspace/pmh-web — PMH Phase 0 web shell (Angular 21)

The engineering foundation workspace for PMH (Portfolio Monitoring Hub). It has no business modules, no financial data and no mocked identity.

## Stack
- Angular 21.2: standalone components, zoneless change detection, signals and RxJS, reactive forms, SCSS
- Angular Material 21 (custom "Vault" theme: ink-teal + brass on paper neutrals; IBM Plex Sans/Serif/Mono)
- `@angular/build:application` (esbuild) for builds, `@angular/build:unit-test` running Vitest + jsdom

## Scripts (run with `pnpm --filter @workspace/pmh-web run <script>`)
| Script | Command |
|---|---|
| `dev` | `ng serve --host 0.0.0.0 --port $PORT --serve-path $BASE_PATH` (`allowedHosts: true` in angular.json) |
| `build` | `ng build --configuration production --base-href $BASE_PATH` → `dist/public` (matches artifact `publicDir`) |
| `test` | `ng test --watch=false` (Vitest) |
| `typecheck` | `tsc` over app and spec tsconfigs |

## API
- Contract types come from `src/app/core/api/generated.ts` (Orval output, do not edit). `PlatformApiService` combines the generated URL builders with the `API_BASE_URL` token (`/api`) and calls them through `HttpClient`.
- `GET /api/v1/platform/status` and `GET /api/v1/platform/documentation/{name}` are public.
- `GET /api/v1/platform/context` is called without credentials. A 401 or 403 response is shown as "protected". The client never creates a user.

## Routes (all lazy `loadComponent`)
`/` overview with live status · `/architecture` · `/documentation` and `/documentation/:name` · `/roadmap` (phases 0 to 10 plus a live foundation gate) · `/security` (live fail-closed check) · `/design-system` · `**` not found.

## Micro-frontends
Every route is a lazy standalone boundary that can later become a remote. `@angular-architects/native-federation` is the intended mechanism, but it is **not installed or tested** in Phase 0.

## Host authentication adapter
`core/auth/host-auth.ts` defines `HostAuthContext` (`getAccessToken(): Observable<string | null>`) and the `HOST_AUTH_CONTEXT` injection token. The default `NoHostAuthContext` returns `null`. There is no login, no fake user and no token or password input. `hostAuthInterceptor` adds `Authorization: Bearer …` only to `/api/...` requests, and only when a host adapter supplies a token. A future enterprise host provides its own adapter that keeps tokens in memory. No real identity provider is connected, so the token path is covered only by unit tests.
