import { InjectionToken } from '@angular/core';

/** Root-relative API prefix. Generated contract URLs (e.g. /v1/platform/status) are appended to it. */
export const API_BASE_URL = new InjectionToken<string>('API_BASE_URL', { providedIn: 'root', factory: () => '/api' });
