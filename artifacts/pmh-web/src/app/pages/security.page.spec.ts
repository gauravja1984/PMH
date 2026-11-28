import { TestBed } from '@angular/core/testing';
import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { SecurityPage } from './security.page';
import { hostAuthInterceptor } from '../core/auth/host-auth';
import { signal } from '@angular/core';
import { EntraAuthService } from '../core/auth/entra-auth.service';

const URL = '/api/v1/platform/context';

describe('SecurityPage', () => {
  let http: HttpTestingController;
  let auth: {
    configuration: ReturnType<typeof signal>; state: ReturnType<typeof signal>;
    busy: ReturnType<typeof signal<boolean>>; error: ReturnType<typeof signal<string | null>>;
    signedIn: ReturnType<typeof signal<boolean>>; enabled: ReturnType<typeof signal<boolean>>;
    redirectUri: string; signIn: ReturnType<typeof vi.fn>; signOut: ReturnType<typeof vi.fn>;
    reloadConfiguration: ReturnType<typeof vi.fn>;
  };
  async function setup() {
    auth = {
      configuration: signal({ enabled: false, errors: ['Administrator-issued GUID required.'] }),
      state: signal('blocked'), busy: signal(false), error: signal<string | null>(null),
      signedIn: signal(false), enabled: signal(false), redirectUri: 'https://pmh.example.test/auth/redirect.html',
      signIn: vi.fn(), signOut: vi.fn(), reloadConfiguration: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [provideRouter([]), provideHttpClient(withInterceptors([hostAuthInterceptor])), provideHttpClientTesting(),
        { provide: EntraAuthService, useValue: auth }],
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
    expect(f.nativeElement.querySelector('[aria-labelledby="probe-h"] .chip.warn')?.textContent).toContain('403');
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
    (f.nativeElement.querySelector('[aria-labelledby="probe-h"] .panel-head button') as HTMLButtonElement).click();
    http.expectOne(URL).flush(null, { status: 401, statusText: 'Unauthorized' });
    await f.whenStable();
    expect(text(f)).toContain('HTTP 401');
  });

  it('keeps sign-in disabled and shows actionable configuration errors', async () => {
    const f = await setup();
    http.expectOne(URL).flush(null, { status: 401, statusText: 'Unauthorized' });
    await f.whenStable();
    const button = Array.from(f.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>)
      .find((b) => b.textContent?.includes('Sign in with Microsoft'));
    expect(button?.disabled).toBe(true);
    expect(text(f)).toContain('Administrator-issued GUID required.');
    expect(text(f)).toContain('/auth/redirect.html');
    expect(text(f)).toContain('Phase 1 remains gated');
  });

  it('renders server-validated context and admin denial, then clears evidence on sign-out', async () => {
    const f = await setup();
    http.expectOne(URL).flush(null, { status: 401, statusText: 'Unauthorized' });
    auth.enabled.set(true);
    auth.signedIn.set(true);
    await f.whenStable();
    const buttons = () => Array.from(f.nativeElement.querySelectorAll('button') as NodeListOf<HTMLButtonElement>);
    buttons().find((b) => b.textContent?.includes('Verify API access'))!.click();
    http.expectOne(URL).flush({ subject: 'synthetic-user', roles: ['ROLE_AUDITOR'], authenticationMode: 'OIDC_JWT' });
    http.expectOne('/api/v1/platform/diagnostics').flush(null, { status: 403, statusText: 'Forbidden' });
    await f.whenStable();
    expect(text(f)).toContain('API accepted the signed-in identity.');
    expect(text(f)).toContain('ROLE_AUDITOR');
    expect(text(f)).toContain('HTTP 403');
    buttons().find((b) => b.textContent?.trim() === 'Sign out')!.click();
    await f.whenStable();
    expect(text(f)).not.toContain('synthetic-user');
    expect(text(f)).not.toContain('ROLE_AUDITOR');
  });
});
