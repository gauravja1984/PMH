import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, catchError, map, of } from 'rxjs';
import { API_BASE_URL } from './api-base';
import {
  getGetDocumentationUrl,
  getGetPlatformStatusUrl,
  getGetUserContextUrl,
  type PlatformStatus,
  type Problem,
  type UserContext,
} from './generated';

/** Outcome of probing the protected context endpoint. Never fabricates a user. */
export type ContextProbe =
  | { kind: 'authenticated'; context: UserContext }
  | { kind: 'protected'; status: 401 | 403; problem: Problem | null }
  | { kind: 'error'; status: number; message: string };

@Injectable({ providedIn: 'root' })
export class PlatformApiService {
  private readonly http = inject(HttpClient);
  private readonly base = inject(API_BASE_URL);

  status(): Observable<PlatformStatus> {
    return this.http.get<PlatformStatus>(this.base + getGetPlatformStatusUrl());
  }

  documentation(name: string): Observable<string> {
    return this.http.get(this.base + getGetDocumentationUrl(encodeURIComponent(name)), { responseType: 'text' });
  }

  /**
   * Calls the context endpoint with whatever the host auth adapter supplies (Phase 0: nothing).
   * 401 is the expected refusal under the current contract; 403 is still a refusal but unexpected.
   * A single refused request is evidence for that request only, not full authentication verification.
   */
  probeContext(): Observable<ContextProbe> {
    return this.http.get<UserContext>(this.base + getGetUserContextUrl()).pipe(
      map((context): ContextProbe => ({ kind: 'authenticated', context })),
      catchError((err: HttpErrorResponse) => {
        if (err.status === 401 || err.status === 403) {
          const problem = err.error && typeof err.error === 'object' ? (err.error as Problem) : null;
          return of<ContextProbe>({ kind: 'protected', status: err.status, problem });
        }
        return of<ContextProbe>({ kind: 'error', status: err.status, message: describeHttpError(err) });
      }),
    );
  }
}

export function describeHttpError(err: unknown): string {
  if (err instanceof HttpErrorResponse) {
    if (err.status === 0) return 'Network error: the API could not be reached.';
    const body = err.error;
    if (body && typeof body === 'object' && 'detail' in body) return `${err.status} ${(body as Problem).title}: ${(body as Problem).detail}`;
    return `HTTP ${err.status}${err.statusText ? ' ' + err.statusText : ''}`;
  }
  return err instanceof Error ? err.message : 'Unexpected error';
}
