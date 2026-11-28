import { Component, inject, signal } from '@angular/core';
import { HOST_AUTH_CONTEXT } from '../core/auth/host-auth';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ContextProbe, PlatformApiService } from '../core/api/platform-api.service';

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
      <h1 class="page-title">Fail-closed identity</h1>
      <p class="lede">No identity provider is configured, so this workspace has no sign-in and no token. The protected context endpoint should refuse the request with 401. A refusal confirms only that this one anonymous request was refused. It is not complete authentication verification.</p>

      <section class="panel" aria-labelledby="probe-h">
        <div class="panel-head"><span id="probe-h">Live boundary check</span>
          <button class="btn primary" type="button" (click)="run()" [disabled]="probe() === 'loading'">{{ probe() === 'loading' ? 'Checking' : 'Run check again' }}</button>
        </div>
        <div class="probe">
          <div>
            <pre class="req">GET /api/v1/platform/context
Authorization: (none, host adapter: {{ authKind }})
Accept: application/json</pre>
            <p style="margin:0;font-size:13px;color:var(--pmh-ink-2)">Sent from this browser through the host auth adapter, which supplies no token in Phase 0. No user, role or token is invented on the client, and there is no credential entry.</p>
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
          <li>Identity provider integration is a later-phase concern and is not simulated. A future enterprise host supplies tokens through the <code>HOST_AUTH_CONTEXT</code> adapter, held in memory only.</li>
          <li>One refused anonymous request is a smoke check. Token validation, roles and expiry need dedicated backend tests.</li>
        </ol>
      </section>
      <p style="margin-top:16px"><a class="btn" routerLink="/documentation/SECURITY_DESIGN">Read the security design</a></p>
    </div>
  `,
})
export class SecurityPage {
  private readonly api = inject(PlatformApiService);
  protected readonly authKind = inject(HOST_AUTH_CONTEXT).kind;
  protected readonly probe = signal<ContextProbe | 'loading'>('loading');
  protected readonly checkedAt = signal<Date | null>(null);

  constructor() { this.run(); }

  protected result(): ContextProbe | null { const p = this.probe(); return p === 'loading' ? null : p; }

  protected run(): void {
    this.probe.set('loading');
    this.api.probeContext().subscribe((r) => { this.probe.set(r); this.checkedAt.set(new Date()); });
  }
}
