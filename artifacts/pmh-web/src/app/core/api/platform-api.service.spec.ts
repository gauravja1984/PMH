import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { PlatformApiService, ContextProbe } from './platform-api.service';
import { toLoadState, LoadState } from './load-state';
import type { PlatformStatus } from './generated';

describe('PlatformApiService', () => {
  let api: PlatformApiService;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideHttpClient(), provideHttpClientTesting()] });
    api = TestBed.inject(PlatformApiService);
    http = TestBed.inject(HttpTestingController);
  });
  afterEach(() => http.verify());

  it('reads status from /api + generated URL', () => {
    const body: PlatformStatus = { application: 'pmh', phase: '0', checkedAt: 't', database: 'up', migrations: 3, backend: 'x', securityMode: 'fail-closed', businessModulesEnabled: false };
    let got: PlatformStatus | undefined;
    api.status().subscribe((s) => (got = s));
    http.expectOne('/api/v1/platform/status').flush(body);
    expect(got).toEqual(body);
  });

  it('requests documentation as text', () => {
    let got = '';
    api.documentation('README').subscribe((s) => (got = s));
    const req = http.expectOne('/api/v1/platform/documentation/README');
    expect(req.request.responseType).toBe('text');
    req.flush('# Hi');
    expect(got).toBe('# Hi');
  });

  it('treats 401 on context as protected, not as a user', () => {
    let got: ContextProbe | undefined;
    api.probeContext().subscribe((r) => (got = r));
    const req = http.expectOne('/api/v1/platform/context');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({ type: 'about:blank', title: 'Unauthorized', status: 401, detail: 'Bearer token required', instance: '/x', correlationId: 'c1' }, { status: 401, statusText: 'Unauthorized' });
    expect(got?.kind).toBe('protected');
  });

  it('reports server errors on context as error', () => {
    let got: ContextProbe | undefined;
    api.probeContext().subscribe((r) => (got = r));
    http.expectOne('/api/v1/platform/context').flush('boom', { status: 500, statusText: 'Server Error' });
    expect(got).toEqual({ kind: 'error', status: 500, message: 'HTTP 500 Server Error' });
  });

  it('toLoadState emits loading then error', () => {
    const states: LoadState<PlatformStatus>['state'][] = [];
    toLoadState(api.status()).subscribe((s) => states.push(s.state));
    http.expectOne('/api/v1/platform/status').flush(null, { status: 503, statusText: 'Unavailable' });
    expect(states).toEqual(['loading', 'error']);
  });
});
