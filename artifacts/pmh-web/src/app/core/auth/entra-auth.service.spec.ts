import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import type { AccountInfo, AuthenticationResult } from '@azure/msal-browser';
import { firstValueFrom } from 'rxjs';
import { ENTRA_CLIENT_FACTORY, EntraAuthService } from './entra-auth.service';

const CONFIG = '/api/v1/platform/auth-configuration';
const API = '33333333-3333-4333-8333-333333333333';
const valid = {
  provider: 'MICROSOFT_ENTRA', state: 'READY', enabled: true,
  tenantId: '11111111-1111-4111-8111-111111111111',
  clientId: '22222222-2222-4222-8222-222222222222',
  authority: 'https://login.microsoftonline.com/11111111-1111-4111-8111-111111111111',
  scope: `api://${API}/access_as_user`, errors: [],
};
const account: AccountInfo = {
  homeAccountId: 'test-home', localAccountId: 'test-local', environment: 'login.microsoftonline.com',
  tenantId: valid.tenantId, username: 'synthetic@example.test',
};
const result = { account, accessToken: 'synthetic-access-token' } as AuthenticationResult;

describe('EntraAuthService', () => {
  let http: HttpTestingController;
  let client: {
    initialize: ReturnType<typeof vi.fn>; loginPopup: ReturnType<typeof vi.fn>;
    acquireTokenSilent: ReturnType<typeof vi.fn>; logoutPopup: ReturnType<typeof vi.fn>;
    clearCache: ReturnType<typeof vi.fn>;
  };
  let factory: ReturnType<typeof vi.fn>;
  let auth: EntraAuthService;

  beforeEach(() => {
    client = {
      initialize: vi.fn().mockResolvedValue(undefined), loginPopup: vi.fn().mockResolvedValue(result),
      acquireTokenSilent: vi.fn().mockResolvedValue(result), logoutPopup: vi.fn().mockResolvedValue(undefined),
      clearCache: vi.fn().mockResolvedValue(undefined),
    };
    factory = vi.fn().mockResolvedValue(client);
    TestBed.configureTestingModule({ providers: [
      provideHttpClient(), provideHttpClientTesting(), { provide: ENTRA_CLIENT_FACTORY, useValue: factory },
    ] });
    http = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(EntraAuthService);
  });
  afterEach(() => http.verify());

  async function configure() {
    http.expectOne(CONFIG).flush(valid);
    await vi.waitFor(() => expect(auth.state()).toBe('signed_out'));
  }

  it('does not initialize MSAL or issue tokens for placeholder settings', async () => {
    const request = http.expectOne(CONFIG);
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({ ...valid, state: 'INVALID', enabled: false, errors: ['Administrator-issued GUID required.'] });
    await vi.waitFor(() => expect(auth.state()).toBe('blocked'));
    await auth.signIn();
    expect(factory).not.toHaveBeenCalled();
    expect(await firstValueFrom(auth.getAccessToken())).toBeNull();
  });

  it('uses memory-only cache and the dedicated same-origin response bridge', async () => {
    await configure();
    const options = factory.mock.calls[0][0];
    expect(options.cache.cacheLocation).toBe('memoryStorage');
    expect(options.auth.redirectUri).toBe(new URL('auth/redirect.html', document.baseURI).href);
    expect(options.auth.authority).toBe(valid.authority);
    expect(options.auth.clientSecret).toBeUndefined();
  });

  it('uses delegated scope and silent renewal after a successful popup', async () => {
    await configure();
    await auth.signIn();
    expect(auth.signedIn()).toBe(true);
    expect(client.loginPopup).toHaveBeenCalledWith({ scopes: [valid.scope], prompt: 'select_account' });
    expect(await firstValueFrom(auth.getAccessToken())).toBe('synthetic-access-token');
    expect(client.acquireTokenSilent).toHaveBeenCalledWith({ account, scopes: [valid.scope] });
  });

  it('does not fabricate a session after popup cancellation or malformed result', async () => {
    await configure();
    client.loginPopup.mockRejectedValueOnce(new Error('internal-provider-detail'));
    await auth.signIn();
    expect(auth.signedIn()).toBe(false);
    expect(auth.error()).toContain('failed or was cancelled');
    expect(auth.error()).not.toContain('internal-provider-detail');
    client.loginPopup.mockResolvedValueOnce({ account: null, accessToken: '' });
    await auth.signIn();
    expect(auth.signedIn()).toBe(false);
  });

  it('opens only one popup for overlapping sign-in clicks', async () => {
    await configure();
    await Promise.all([auth.signIn(), auth.signIn()]);
    expect(client.loginPopup).toHaveBeenCalledTimes(1);
    expect(auth.signedIn()).toBe(true);
  });

  it('blocks the request on renewal failure instead of downgrading it to anonymous', async () => {
    await configure();
    await auth.signIn();
    client.acquireTokenSilent.mockRejectedValueOnce(new Error('interaction-required'));
    await expect(firstValueFrom(auth.getAccessToken())).rejects.toThrow('Entra access token unavailable');
    expect(auth.signedIn()).toBe(false);
    expect(auth.error()).toContain('API request was not sent');
    expect(client.clearCache).toHaveBeenCalled();
  });

  it('clears local identity even when provider sign-out fails', async () => {
    await configure();
    await auth.signIn();
    client.logoutPopup.mockRejectedValueOnce(new Error('popup-blocked'));
    await auth.signOut();
    expect(auth.signedIn()).toBe(false);
    expect(client.clearCache).toHaveBeenCalled();
    expect(auth.error()).toContain('Signed out locally');
    expect(await firstValueFrom(auth.getAccessToken())).toBeNull();
  });

  it('does not attach a token returned after sign-out', async () => {
    await configure();
    await auth.signIn();
    let resolve!: (value: AuthenticationResult) => void;
    client.acquireTokenSilent.mockReturnValueOnce(new Promise<AuthenticationResult>((done) => { resolve = done; }));
    const pending = firstValueFrom(auth.getAccessToken());
    await vi.waitFor(() => expect(client.acquireTokenSilent).toHaveBeenCalled());
    await auth.signOut();
    resolve(result);
    await expect(pending).rejects.toThrow('Entra access token unavailable');
    expect(auth.signedIn()).toBe(false);
  });

  it('reports configuration outages and allows an explicit retry', async () => {
    http.expectOne(CONFIG).flush(null, { status: 503, statusText: 'Unavailable' });
    await vi.waitFor(() => expect(auth.state()).toBe('blocked'));
    expect(auth.error()).toContain('configuration could not be loaded');
    const retry = auth.reloadConfiguration();
    http.expectOne(CONFIG).flush(valid);
    await retry;
    expect(auth.enabled()).toBe(true);
    expect(auth.error()).toBeNull();
  });
});
