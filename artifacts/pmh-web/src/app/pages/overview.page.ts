import { Component, inject } from '@angular/core';
import { DatePipe } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PlatformStatusStore } from '../core/api/platform-status.store';
import { toneFor } from '../shared/tone';

@Component({
  selector: 'pmh-overview',
  imports: [RouterLink, DatePipe],
  styles: `
    .hero { display: grid; grid-template-columns: minmax(0, 1.3fr) minmax(0, 1fr); gap: 32px; align-items: end; padding-bottom: 24px; border-bottom: 1px solid var(--pmh-rule); }
    .hero h1 { font: 600 clamp(28px, 4vw, 46px)/1.05 var(--pmh-serif); margin: 0 0 14px; letter-spacing: -0.02em; }
    .hero h1 em { font-style: normal; color: var(--pmh-vault-2); border-bottom: 3px solid var(--pmh-brass); }
    .scope { font: 500 12px/1.7 var(--pmh-mono); color: var(--pmh-ink-2); border-left: 2px solid var(--pmh-brass); padding-left: 14px; margin: 0; }
    .scope b { color: var(--pmh-ink); font-weight: 500; }
    .live { margin-top: 24px; }
    .stamp { font: 400 11.5px var(--pmh-mono); color: var(--pmh-ink-3); }
    .ledger dd .chip { font-size: 10.5px; }
    .two { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
    ul.check { list-style: none; margin: 0; padding: 0; }
    ul.check li { padding: 8px 14px; border-bottom: 1px dashed var(--pmh-rule); font-size: 13px; display: flex; gap: 10px; }
    ul.check li:last-child { border-bottom: 0; }
    ul.check li::before { content: ''; flex: none; width: 8px; height: 8px; margin-top: 6px; border-radius: 1px; background: var(--pmh-ok); }
    ul.check.no li::before { background: transparent; border: 1px solid var(--pmh-ink-3); }
    .routes { display: grid; grid-template-columns: repeat(auto-fill, minmax(230px, 1fr)); gap: 1px; background: var(--pmh-rule); border: 1px solid var(--pmh-rule); border-radius: var(--pmh-radius); overflow: hidden; }
    .routes a { background: var(--pmh-surface); padding: 14px 16px; text-decoration: none; color: var(--pmh-ink); display: flex; flex-direction: column; gap: 4px; transition: background 0.15s; }
    .routes a:hover { background: var(--pmh-vault-tint); }
    .routes a span { font: 500 11px var(--pmh-mono); color: var(--pmh-brass); }
    .routes a small { color: var(--pmh-ink-3); font-size: 12.5px; }
    @media (max-width: 860px) { .hero, .two { grid-template-columns: 1fr; } }
  `,
  template: `
    <div class="page">
      <section class="hero">
        <div>
          <p class="eyebrow">Phase 0 · Engineering foundation</p>
          <h1>The ground floor of contractual monitoring, <em>verified before it is built on.</em></h1>
          <p class="lede">PMH will monitor covenants, document obligations and rules for Mid-Market and EMM commercial banking. This workspace shows only what exists today: the platform shell, its live health, its documentation and its security boundary.</p>
        </div>
        <p class="scope">
          <b>Environment</b> &nbsp;Development only<br>
          <b>Business modules</b> &nbsp;Not started<br>
          <b>Docker verification</b> &nbsp;Passed externally, 2026-11-28<br>
          <b>Identity</b> &nbsp;Fail-closed, no session in this UI
        </p>
      </section>

      <section class="live panel" aria-labelledby="live-h" aria-live="polite">
        <div class="panel-head">
          <span id="live-h">Live platform status <code class="stamp">GET /api/v1/platform/status</code></span>
          <span style="display:flex;gap:10px;align-items:center">
            @if (store.lastFetchedAt(); as t) { <span class="stamp">fetched {{ t | date: 'HH:mm:ss' }}</span> }
            <button class="btn" type="button" (click)="store.refresh()" [disabled]="store.status().state === 'loading'">Re-check</button>
          </span>
        </div>
        @switch (store.status().state) {
          @case ('loading') {
            <div class="panel-body" aria-busy="true">
              @for (w of [60, 45, 70, 50, 40, 55]; track $index) { <span class="skel" [style.width.%]="w" style="margin:10px 0"></span> }
            </div>
          }
          @case ('error') {
            <div class="panel-body">
              <div class="error-box" role="alert">
                <span><strong>Status unavailable.</strong> {{ errorMessage() }} No status is shown rather than an assumed one.</span>
                <button class="btn" type="button" (click)="store.refresh()">Retry</button>
              </div>
            </div>
          }
          @case ('ok') {
            @if (statusValue(); as s) {
              <dl class="kv ledger">
                <dt>Application</dt><dd>{{ s.application }}</dd>
                <dt>Phase</dt><dd>{{ s.phase }}</dd>
                <dt>Backend</dt><dd>{{ s.backend }}</dd>
                <dt>Database</dt><dd><span class="chip {{ tone(s.database) }}">{{ s.database }}</span></dd>
                <dt>Applied migrations</dt><dd>{{ s.migrations }}</dd>
                <dt>Security mode</dt><dd>{{ s.securityMode }}</dd>
                <dt>Business modules enabled</dt><dd><span class="chip {{ s.businessModulesEnabled ? 'warn' : 'neutral' }}">{{ s.businessModulesEnabled ? 'true (unexpected in Phase 0)' : 'false' }}</span></dd>
                <dt>Server checked at</dt><dd>{{ s.checkedAt }}</dd>
              </dl>
            }
          }
        }
      </section>

      <h2 class="section-title">Phase 0 boundary</h2>
      <div class="two">
        <section class="panel"><div class="panel-head">In this foundation</div>
          <ul class="check">
            <li>Angular 21 standalone shell with lazy routes</li>
            <li>Public platform status endpoint backed by the database</li>
            <li>Protected user context endpoint that rejects anonymous calls</li>
            <li>Project documentation served by the API and rendered here</li>
            <li>OpenAPI-generated contract types shared with the client</li>
            <li>Externally verified Docker builds and Compose startup; evidence in Development status</li>
          </ul>
        </section>
        <section class="panel"><div class="panel-head">Deliberately absent</div>
          <ul class="check no">
            <li>Borrowers, facilities, covenants or financial figures</li>
            <li>Compliance pass or breach statuses</li>
            <li>A signed-in user or mocked identity</li>
            <li>Production deployment or bank-certified container images</li>
            <li>Tested micro-frontend federation at runtime</li>
          </ul>
        </section>
      </div>

      <h2 class="section-title">Workspace</h2>
      <nav class="routes" aria-label="Workspace sections">
        <a routerLink="/architecture"><span>01</span>Architecture<small>Layers, boundaries and contract flow</small></a>
        <a routerLink="/documentation"><span>02</span>Documentation<small>19 project documents, read live from the API</small></a>
        <a routerLink="/roadmap"><span>03</span>Roadmap & gate<small>Phases 0 to 10 and the foundation exit gate</small></a>
        <a routerLink="/security"><span>04</span>Security<small>Run the fail-closed identity check</small></a>
        <a routerLink="/design-system"><span>05</span>Design system<small>Tokens, status language, form patterns</small></a>
      </nav>
    </div>
  `,
})
export class OverviewPage {
  protected readonly store = inject(PlatformStatusStore);
  protected readonly tone = toneFor;
  protected statusValue() { const s = this.store.status(); return s.state === 'ok' ? s.value : null; }
  protected errorMessage() { const s = this.store.status(); return s.state === 'error' ? s.message : ''; }
}
