import { HttpBackend, HttpClient } from '@angular/common/http';
import { Injectable, InjectionToken, computed, inject, signal } from '@angular/core';
import type { AccountInfo, Configuration, IPublicClientApplication } from '@azure/msal-browser';
import { Observable, defer, firstValueFrom } from 'rxjs';
import { API_BASE_URL } from '../api/api-base';
import { type AuthConfiguration, getGetAuthConfigurationUrl } from '../api/generated';
import type { HostAuthContext } from './host-auth';

export type EntraClient = Pick<IPublicClientApplication,
  'initialize' | 'loginPopup' | 'acquireTokenSilent' | 'logoutPopup' | 'clearCache'>;

/** Lazy load the official library only after configuration passes validation. */
export const ENTRA_CLIENT_FACTORY = new InjectionToken<(configuration: Configuration) => Promise<EntraClient>>(
  'ENTRA_CLIENT_FACTORY', {
    providedIn: 'root',
    factory: () => async (configuration) => {
      const { PublicClientApplication } = await import('@azure/msal-browser');
      return new PublicClientApplication(configuration);
    },
  },
);

@Injectable({ providedIn: 'root' })
export class EntraAuthService implements HostAuthContext {
  readonly kind = 'microsoft-entra';
  readonly configuration = signal<AuthConfiguration | null>(null);
  readonly state = signal<'loading' | 'blocked' | 'signed_out' | 'signed_in'>('loading');
  readonly busy = signal(false);
  readonly error = signal<string | null>(null);
  readonly signedIn = computed(() => this.state() === 'signed_in');
  readonly enabled = computed(() => this.configuration()?.enabled === true && this.state() !== 'blocked');
  private readonly rawHttp = new HttpClient(inject(HttpBackend));
  private readonly base = inject(API_BASE_URL);
  private readonly createClient = inject(ENTRA_CLIENT_FACTORY);
  private client: EntraClient | null = null;
  private account: AccountInfo | null = null;
  private generation = 0;
  private ready: Promise<void> = this.initialize();

  /** Separate from Angular so popup callbacks never bootstrap the application or call APIs. */
  get redirectUri(): string {
    return new URL('auth/redirect.html', document.baseURI).href;
  }

  private async initialize(): Promise<void> {
    this.state.set('loading');
    this.error.set(null);
    try {
      // Bypass the bearer interceptor to avoid an authentication/bootstrap request cycle.
      const config = await firstValueFrom(this.rawHttp.get<AuthConfiguration>(this.base + getGetAuthConfigurationUrl()));
      this.configuration.set(config);
      if (!config.enabled || config.state !== 'READY') {
        this.state.set('blocked');
        return;
      }
      this.client = await this.createClient({
        auth: { clientId: config.clientId, authority: config.authority, redirectUri: this.redirectUri },
        cache: { cacheLocation: 'memoryStorage' },
        system: { loggerOptions: { piiLoggingEnabled: false, loggerCallback: () => {} } },
      });
      await this.client.initialize();
      this.state.set('signed_out');
    } catch {
      this.client = null;
      this.state.set('blocked');
      this.error.set('Sign-in configuration could not be loaded or initialized. Check the API and administrator setup.');
    }
  }

  async reloadConfiguration(): Promise<void> {
    if (this.busy() || this.signedIn()) return;
    this.ready = this.initialize();
    await this.ready;
  }

  async signIn(): Promise<void> {
    if (this.busy()) return;
    await this.ready;
    if (this.busy()) return;
    const config = this.configuration();
    if (!this.enabled() || !this.client || !config) return;
    this.busy.set(true);
    this.error.set(null);
    try {
      const result = await this.client.loginPopup({ scopes: [config.scope], prompt: 'select_account' });
      if (!result.account || !result.accessToken) throw new Error('Missing delegated identity');
      this.account = result.account;
      this.generation++;
      this.state.set('signed_in');
      // API context, not local SDK state, determines whether the server accepts this identity.
    } catch {
      this.account = null;
      await this.client.clearCache().catch(() => {});
      this.state.set('signed_out');
      this.error.set('Microsoft sign-in failed or was cancelled. Check popup permissions, consent and the registered callback URI.');
    } finally {
      this.busy.set(false);
    }
  }

  getAccessToken(): Observable<string | null> {
    return defer(async () => {
      await this.ready;
      if (!this.signedIn() || !this.account || !this.client) return null;
      const generation = this.generation;
      try {
        const result = await this.client.acquireTokenSilent({
          account: this.account, scopes: [this.configuration()!.scope],
        });
        // Never attach an identity that was signed out while renewal was in flight.
        if (generation !== this.generation || !this.signedIn()) throw new Error('Identity changed');
        if (!result.accessToken) throw new Error('Missing access token');
        return result.accessToken;
      } catch {
        if (generation === this.generation) {
          this.generation++;
          this.account = null;
          this.state.set('signed_out');
          await this.client.clearCache().catch(() => {});
          this.error.set('Your sign-in needs renewal. Sign in again; the API request was not sent.');
        }
        throw new Error('Entra access token unavailable. Sign in again.');
      }
    });
  }

  async signOut(): Promise<void> {
    if (this.busy() || !this.client) return;
    this.busy.set(true);
    const account = this.account;
    this.account = null;
    this.generation++;
    this.state.set('signed_out');
    this.error.set(null);
    try {
      await this.client.logoutPopup({ account, postLogoutRedirectUri: this.redirectUri });
    } catch {
      this.error.set('Signed out locally. Microsoft sign-out could not be confirmed; close shared-browser sessions if needed.');
    } finally {
      await this.client.clearCache().catch(() => {});
      this.busy.set(false);
    }
  }
}
