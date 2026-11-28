import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SecurityPage } from './security.page';
import { hostAuthInterceptor } from '../core/auth/host-auth';

const URL = '/api/v1/platform/context';

describe('SecurityPage', () => {
  let http: HttpTestingController;
  async function setup() {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([hostAuthInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    const fixture = TestBed.createComponent(SecurityPage);
    fixture.detectChanges();
    return fixture;
  }
  const text = (f: { nativeElement: HTMLElement }) => f.nativeElement.textContent ?? '';
  afterEach(() => http.verify());

  it('sends no Authorization header with the default adapter and shows skeleton while pending', async () => {
    const f = await setup();
    const req = http.expectOne(URL);
    expect(req.request.headers.has('Authorization')).toBe(false);
    expect(f.nativeElement.querySelector('.skel')).not.toBeNull();
    req.flush(null, { status: 401, statusText: 'Unauthorized' });
  });

  it('401 reads as an expected refusal of this request, not full verification', async () => {
    const f = await setup();
    http.expectOne(URL).flush(
      { type: 'about:blank', title: 'Unauthorized', status: 401, detail: 'Bearer token required', instance: URL, correlationId: 'corr-7' },
      { status: 401, statusText: 'Unauthorized' },
    );
    await f.whenStable();
    expect(text(f)).toContain('HTTP 401');
    expect(text(f)).toContain('Anonymous request refused');
    expect(text(f)).toContain('corr-7');
    expect(text(f)).toContain('not complete authentication verification');
    expect(text(f)).not.toContain('proves');
  });

  it('403 is a refusal flagged as unexpected', async () => {
    const f = await setup();
    http.expectOne(URL).flush(null, { status: 403, statusText: 'Forbidden' });
    await f.whenStable();
    expect(f.nativeElement.querySelector('.chip.warn')?.textContent).toContain('403');
    expect(text(f)).toContain('expects 401');
  });

  it('200 without a token is reported as a defect', async () => {
    const f = await setup();
    http.expectOne(URL).flush({ subject: 'someone', roles: [], authenticationMode: 'jwt' });
    await f.whenStable();
    expect(text(f)).toContain('Unexpected: context returned without a token');
    expect(f.nativeElement.querySelector('.chip.bad')?.textContent).toContain('200');
  });

  it('server errors are inconclusive and can be retried', async () => {
    const f = await setup();
    http.expectOne(URL).flush('boom', { status: 500, statusText: 'Server Error' });
    await f.whenStable();
    expect(text(f)).toContain('Inconclusive');
    (f.nativeElement.querySelector('.panel-head button') as HTMLButtonElement).click();
    http.expectOne(URL).flush(null, { status: 401, statusText: 'Unauthorized' });
    await f.whenStable();
    expect(text(f)).toContain('HTTP 401');
  });
});
