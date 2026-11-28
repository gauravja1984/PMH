import { HttpInterceptorFn } from '@angular/common/http';
import { InjectionToken, inject } from '@angular/core';
import { Observable, of, switchMap, take } from 'rxjs';
import { API_BASE_URL } from '../api/api-base';

/**
 * Contract a future enterprise host (portal shell / IdP SDK) implements to hand PMH an access token.
 * Tokens stay in memory with the host; PMH never stores them, never prompts for credentials.
 */
export interface HostAuthContext {
  /** Human-readable adapter name for diagnostics. */
  readonly kind: string;
  /** Emits a bearer access token, or null when no identity is available. Must complete. */
  getAccessToken(): Observable<string | null>;
}

/** Phase 0 default: no identity provider is configured, so no token is ever produced. */
export class NoHostAuthContext implements HostAuthContext {
  readonly kind = 'none';
  getAccessToken(): Observable<string | null> { return of(null); }
}

export const HOST_AUTH_CONTEXT = new InjectionToken<HostAuthContext>('HOST_AUTH_CONTEXT', {
  providedIn: 'root',
  factory: () => new NoHostAuthContext(),
});

/** Attaches the host-supplied bearer token to same-origin API calls only. No token, no header. */
export const hostAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const base = inject(API_BASE_URL);
  const path = req.url.split('?')[0];
  const publicPaths = [base + '/healthz', base + '/v1/platform/status', base + '/v1/platform/auth-configuration'];
  if (!req.url.startsWith(base + '/') || req.headers.has('Authorization')
      || publicPaths.includes(path) || path.startsWith(base + '/v1/platform/documentation/')) return next(req);
  return inject(HOST_AUTH_CONTEXT).getAccessToken().pipe(
    take(1),
    switchMap((token) => next(token ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : req)),
  );
};
