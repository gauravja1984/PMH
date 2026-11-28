import { Component, effect, inject, signal } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContextProbe, PlatformApiService } from '../core/api/platform-api.service';
import { EntraAuthService } from '../core/auth/entra-auth.service';

@Component({
  selector: 'pmh-security',
  imports: [RouterLink, DatePipe],
  styles: `
    .probe { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.1fr); }
    .probe > div { padding: 16px; }
    .probe > div + div { border-left: 1px solid var(--pmh-rule); }
    .req { font: 12.5px/1.7 var(--pmh-mono); background: var(--pmh-ink); color: #e3ece9; padding: 12px 14px; border-radius: 4px; margin: 0 0 12px; white-space: pre-wrap; }
    .verdict { font: 600 20px var(--pmh-serif); margin: 6px 0 8px; }
    .verdict.ok { color: var(--pmh-ok); } .verdict.warn { color: var(--pmh-warn); } .verdict.bad { color: var(--pmh-bad); }
    .stamp { font: 11.5px var(--pmh-mono); color: var(--pmh-ink-3); }
    ol.rules { margin: 0; padding: 0; list-style: none; counter-reset: r; }
    ol.rules li { counter-increment: r; padding: 10px 14px 10px 44px; position: relative; border-bottom: 1px dashed var(--pmh-rule); font-size: 13.5px; }
    ol.rules li:last-child { border-bottom: 0; }
    ol.rules li::before { content: counter(r, decimal-leading-zero); position: absolute; left: 14px; font: 500 11px/20px var(--pmh-mono); color: var(--pmh-brass); }
    @media (max-width: 860px) { .probe { grid-template-columns: 1fr; } .probe > div + div { border-left: 0; border-top: 1px solid var(--pmh-rule); } }
  `,
  template: `
    <div class="page">
      <p class="eyebrow">04 · Security</p>
      <h1 class="page-title">Enterprise identity</h1>
      <p class="lede">Microsoft Entra sign-in is available only with valid administrator-issued configuration. The API independently validates access tokens and roles. An anonymous refusal or a configured tenant is not complete authentication verification.</p>

      <section class="panel" aria-labelledby="entra-h" style="margin-bottom:24px">
        <div class="panel-head"><span id="entra-h">Microsoft Entra ID</span>
          <span class="chip" [class.ok]="auth.enabled()" [class.warn]="!auth.enabled()">{{ auth.state() === 'loading' ? 'Checking setup' : auth.enabled() ? 'Integration configured · unverified' : 'Administrator setup required' }}</span>
        </div>
        <div style="padding:16px" aria-live="polite">
          @if (auth.configuration(); as config) {
            @if (!config.enabled) {
              <p>Sign-in is disabled. Replace placeholder settings with the actual identifiers from your Entra administrator, then restart the API and reload configuration.</p>
              <ul>@for (issue of config.errors; track issue) { <li>{{ issue }}</li> }</ul>
            }
          }
          <p>Register this exact URI as a <strong>Single-page application</strong> callback:</p>
          <pre class="req" style="overflow-wrap:anywhere">{{ auth.redirectUri }}</pre>
          <p style="font-size:13px">This standalone MSAL response bridge replaces the previously suggested root callback. No client secret is needed. Tokens stay in memory; reloading the app requires sign-in again. For sign-in testing, open PMH in a separate browser tab rather than the embedded preview.</p>
          <div style="display:flex;flex-wrap:wrap;gap:8px">
            <button type="button" class="btn primary" (click)="signIn()" [disabled]="!auth.enabled() || auth.busy() || auth.signedIn()">Sign in with Microsoft</button>
            <button type="button" class="btn" (click)="verifyIdentity()" [disabled]="!auth.signedIn() || auth.busy() || identityLoading()">Verify API access</button>
            <button type="button" class="btn" (click)="signOut()" [disabled]="!auth.signedIn() || auth.busy()">Sign out</button>
            <button type="button" class="btn" (click)="auth.reloadConfiguration()" [disabled]="auth.busy() || auth.signedIn() || auth.state() === 'loading'">Reload configuration</button>
          </div>
          @if (auth.error(); as error) { <p role="alert" class="verdict bad">{{ error }}</p> }
          @if (auth.signedIn()) { <p>Microsoft session active. Only the API checks below establish server-side access for this session.</p> }
          @if (identity(); as r) {
            @if (r.kind === 'authenticated') {
              <p class="verdict ok">API accepted the signed-in identity.</p>
              <p>Subject: <code>{{ r.context.subject }}</code></p>
              <p>Server authorities: <code>{{ r.context.roles.join(', ') || 'No application roles' }}</code></p>
            } @else if (r.kind === 'protected') {
              <p class="verdict bad">API refused the signed-in request: HTTP {{ r.status }}. Check tenant, consent, scope and token configuration.</p>
            } @else {
              <p class="verdict bad">API verification was inconclusive. {{ r.message }}</p>
            }
          }
          @if (admin(); as check) {
            <p>Administrator boundary: <strong>{{ check.status ? 'HTTP ' + check.status : 'Request unavailable' }}</strong> —
              {{ check.outcome === 'allowed' ? 'PLATFORM_ADMIN action permitted.' : check.outcome === 'denied' ? 'Action refused. A non-admin should receive 403.' : 'Check was inconclusive.' }}
            </p>
          }
          <p style="font-size:13px">Real tenant sign-in, both role cases, expiry/renewal, sign-out and provider key rotation still require recorded evidence. Phase 1 remains gated.</p>
        </div>
      </section>

      <section class="panel" aria-labelledby="probe-h">
        <div class="panel-head"><span id="probe-h">Live boundary check</span>
          <button class="btn primary" type="button" (click)="run()" [disabled]="probe() === 'loading'">{{ probe() === 'loading' ? 'Checking' : 'Run check again' }}</button>
        </div>
        <div class="probe">
          <div>
            <pre class="req">GET /api/v1/platform/context
Authorization: (none · deliberately anonymous)
Accept: application/json</pre>
            <p style="margin:0;font-size:13px;color:var(--pmh-ink-2)">This check deliberately bypasses the bearer adapter, even while signed in. It must return 401. No identity or token is invented.</p>
          </div>
          <div aria-live="polite">
            @if (probe() === 'loading') {
              <span class="skel" style="width:30%;margin:6px 0 14px"></span>
              <span class="skel" style="width:70%;height:20px;margin-bottom:12px"></span>
              <span class="skel" style="width:85%"></span>
            } @else {
              @if (result(); as r) {
                @switch (r.kind) {
                  @case ('protected') {
                    @if (r.status === 401) {
                      <span class="chip ok">HTTP 401</span>
                      <p class="verdict ok">Anonymous request refused, as the current contract expects.</p>
                    } @else {
                      <span class="chip warn">HTTP {{ r.status }}</span>
                      <p class="verdict warn">Refused, but with {{ r.status }}. The contract expects 401.</p>
                    }
                    @if (r.problem; as pb) {
                      <dl class="kv" style="border:1px solid var(--pmh-rule);border-radius:4px">
                        <dt>title</dt><dd>{{ pb.title }}</dd>
                        <dt>detail</dt><dd>{{ pb.detail }}</dd>
                        @if (pb.correlationId) { <dt>correlationId</dt><dd>{{ pb.correlationId }}</dd> }
                      </dl>
                    }
                  }
                  @case ('authenticated') {
                    <span class="chip bad">HTTP 200</span>
                    <p class="verdict bad">Unexpected: context returned without a token.</p>
                    <p>Subject <code>{{ r.context.subject }}</code> via <code>{{ r.context.authenticationMode }}</code>. Treat this as a security defect.</p>
                  }
                  @case ('error') {
                    <span class="chip bad">{{ r.status === 0 ? 'Network' : 'HTTP ' + r.status }}</span>
                    <p class="verdict bad">Inconclusive.</p>
                    <p>{{ r.message }} The boundary could not be confirmed.</p>
                  }
                }
              }
              @if (checkedAt(); as t) { <p class="stamp">checked {{ t | date: 'HH:mm:ss' }}</p> }
            }
          </div>
        </div>
      </section>

      <h2 class="section-title">Rules in force</h2>
      <section class="panel">
        <ol class="rules">
          <li>Protected endpoints reject requests without a valid bearer token, returning a Problem document.</li>
          <li>The frontend never fabricates a user, role or session to make screens render.</li>
          <li>Public endpoints are limited to status and documentation; neither exposes customer data.</li>
          <li>Errors carry a correlation id so failures can be traced server-side without leaking internals.</li>
          <li>The Entra adapter supplies only Microsoft-issued access tokens through <code>HOST_AUTH_CONTEXT</code>, held in memory. Invalid configuration never enables sign-in.</li>
          <li>One refused anonymous request is a smoke check. Token validation, roles and expiry need dedicated backend tests.</li>
        </ol>
      </section>
      <p style="margin-top:16px;display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn" routerLink="/documentation/ENTRA_SSO_SETUP">Administrator setup checklist</a>
        <a class="btn" routerLink="/documentation/SECURITY_DESIGN">Read the security design</a>
      </p>
    </div>
  `,
})
export class SecurityPage {
  private readonly api = inject(PlatformApiService);
  protected readonly auth = inject(EntraAuthService);
  protected readonly probe = signal<ContextProbe | 'loading'>('loading');
  protected readonly checkedAt = signal<Date | null>(null);
  protected readonly identity = signal<ContextProbe | null>(null);
  protected readonly identityLoading = signal(false);
  protected readonly admin = signal<{ status: number; outcome: 'allowed' | 'denied' | 'error' } | null>(null);
  private identityGeneration = 0;

  constructor() {
    effect(() => { if (!this.auth.signedIn()) this.clearIdentity(); });
    this.run();
  }

  protected result(): ContextProbe | null { const p = this.probe(); return p === 'loading' ? null : p; }

  protected run(): void {
    this.probe.set('loading');
    this.api.probeContext(true).subscribe((r) => { this.probe.set(r); this.checkedAt.set(new Date()); });
  }

  protected async signIn(): Promise<void> {
    this.clearIdentity();
    await this.auth.signIn();
    if (this.auth.signedIn()) this.verifyIdentity();
  }

  protected async signOut(): Promise<void> {
    this.clearIdentity();
    await this.auth.signOut();
  }

  private clearIdentity(): void {
    this.identityGeneration++;
    this.identity.set(null);
    this.admin.set(null);
    this.identityLoading.set(false);
  }

  protected verifyIdentity(): void {
    this.clearIdentity();
    if (!this.auth.signedIn()) return;
    const generation = this.identityGeneration;
    this.identityLoading.set(true);
    this.api.probeContext().subscribe((r) => {
      if (generation !== this.identityGeneration) return;
      if (!this.auth.signedIn()) {
        this.clearIdentity();
        return;
      }
      this.identity.set(r);
      this.identityLoading.set(false);
      if (r.kind !== 'authenticated') return;
      this.api.probeAdmin().subscribe((check) => {
        if (generation === this.identityGeneration && this.auth.signedIn()) this.admin.set(check);
      });
    });
  }
}
