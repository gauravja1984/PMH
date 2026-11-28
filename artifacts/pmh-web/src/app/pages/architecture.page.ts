import { Component, inject } from '@angular/core';
import { PlatformStatusStore } from '../core/api/platform-status.store';
import { toneFor, Tone } from '../shared/tone';
import { RouterLink } from '@angular/router';
import { API_BASE_URL } from '../core/api/api-base';

interface Layer { name: string; tech: string; owns: string; state: 'implemented' | 'pending' | 'planned'; live?: 'api' | 'database' | 'security'; }
interface Badge { tone: Tone; text: string; }

@Component({
  selector: 'pmh-architecture',
  imports: [RouterLink],
  styles: `
    .stack { display: flex; flex-direction: column; gap: 0; border: 1px solid var(--pmh-rule-strong); border-radius: var(--pmh-radius); overflow: hidden; }
    .layer { display: grid; grid-template-columns: 40px minmax(0, 1fr) minmax(0, 1.4fr) auto; gap: 14px; align-items: center; padding: 12px 14px; background: var(--pmh-surface); border-bottom: 1px solid var(--pmh-rule); transition: background 0.15s; }
    .badges { display: flex; flex-direction: column; gap: 4px; align-items: flex-end; }
    .layer:hover { background: var(--pmh-vault-tint); }
    .layer:last-child { border-bottom: 0; }
    .layer .n { font: 500 11px var(--pmh-mono); color: var(--pmh-brass); }
    .layer strong { display: block; font-size: 14px; }
    .layer small { font: 400 12px var(--pmh-mono); color: var(--pmh-ink-3); }
    .layer p { margin: 0; font-size: 13px; color: var(--pmh-ink-2); }
    .flow { display: flex; flex-wrap: wrap; align-items: stretch; gap: 0; font-size: 12.5px; }
    .flow div { flex: 1 1 150px; padding: 12px; border: 1px solid var(--pmh-rule); background: var(--pmh-surface); margin-right: -1px; position: relative; }
    .flow div b { display: block; font: 500 11px var(--pmh-mono); color: var(--pmh-vault-2); margin-bottom: 4px; }
    .note { border-left: 3px solid var(--pmh-warn); background: var(--pmh-warn-tint); padding: 12px 14px; font-size: 13px; border-radius: 0 4px 4px 0; }
    @media (max-width: 760px) { .layer { grid-template-columns: 28px 1fr; } .layer p, .layer .badges { grid-column: 2; justify-self: start; align-items: flex-start; } }
  `,
  template: `
    <div class="page">
      <p class="eyebrow">01 · Architecture</p>
      <h1 class="page-title">Layers and boundaries</h1>
      <p class="lede">Each layer has one owner and one contract. The browser never reaches the database; it speaks only the OpenAPI contract under <code>/api</code>. The authoritative design lives in the solution architecture document.</p>

      <h2 class="section-title">Runtime stack</h2>
      <div class="stack">
        @for (l of layers; track l.name; let i = $index) {
          <div class="layer">
            <span class="n">L{{ i + 1 }}</span>
            <span><strong>{{ l.name }}</strong><small>{{ l.tech }}</small></span>
            <p>{{ l.owns }}</p>
            <span class="badges">
              <span class="chip {{ l.state === 'implemented' ? 'info' : l.state === 'pending' ? 'warn' : 'neutral' }}">{{ l.state === 'implemented' ? 'Implemented' : l.state === 'pending' ? 'Verification pending' : 'Not started' }}</span>
              @if (l.live) { @let b = liveBadge(l.live); <span class="chip {{ b.tone }}" title="From GET /api/v1/platform/status">{{ b.text }}</span> }
            </span>
          </div>
        }
      </div>

      <h2 class="section-title">Contract flow</h2>
      <div class="flow" aria-label="Contract flow from specification to screen">
        <div><b>1 · Spec</b>OpenAPI 0.1.0 defines every Phase 0 endpoint</div>
        <div><b>2 · Codegen</b>Orval emits types into <code>core/api/generated.ts</code></div>
        <div><b>3 · Service</b><code>PlatformApiService</code> calls via Angular HttpClient</div>
        <div><b>4 · State</b>RxJS streams mapped to loading, ok and error states</div>
        <div><b>5 · View</b>Standalone components render only what the API returns</div>
      </div>

      <p style="margin-top:16px">
        <a class="btn" [href]="apiBase + '/swagger-ui.html'" target="_blank" rel="noopener">Open API explorer</a>
        <a class="btn" [href]="apiBase + '/openapi.yaml'" target="_blank" rel="noopener">OpenAPI contract</a>
      </p>

      <h2 class="section-title">Boundaries</h2>
      <div class="panel table-wrap">
        <table class="data">
          <thead><tr><th>Boundary</th><th>Rule</th><th>Enforced by</th></tr></thead>
          <tbody>
            <tr><td>Browser to API</td><td>Root-relative <code>/api</code> only; no direct database or service URLs</td><td><code>API_BASE_URL</code> injection token</td></tr>
            <tr><td>Public vs protected</td><td>Status and documentation are public; context requires a bearer token</td><td>Backend auth middleware, see <a routerLink="/security">Security</a></td></tr>
            <tr><td>Phase scope</td><td>No business endpoints or screens until their phase gate passes</td><td><code>businessModulesEnabled: false</code></td></tr>
            <tr><td>Contract drift</td><td>Client types are generated, never hand-written</td><td>Generated file preserved, do not edit</td></tr>
            <tr><td>Frontend modules</td><td>Each future business area ships as a lazy route boundary</td><td>Router <code>loadComponent</code> per route</td></tr>
          </tbody>
        </table>
      </div>

      <h2 class="section-title">Micro-frontend strategy</h2>
      <p class="note">Every page here is a lazily loaded standalone route, the same unit future remotes will expose. Native Federation (<code>&#64;angular-architects/native-federation</code>) is the intended mechanism with the esbuild application builder, but it is <strong>not installed or tested</strong> in Phase 0. See <a routerLink="/documentation/MICRO_FRONTEND_GUIDE">the micro-frontend guide</a>.</p>
    </div>
  `,
})
export class ArchitecturePage {
  protected readonly apiBase = inject(API_BASE_URL);
  private readonly store = inject(PlatformStatusStore);
  protected readonly layers: Layer[] = [
    { name: 'Web shell', tech: 'Angular 21 · Material · RxJS', owns: 'Navigation, layout, rendering of contract data', state: 'implemented' },
    { name: 'API', tech: 'REST · OpenAPI 0.1.0', owns: 'Platform status, context, documentation, diagnostics validation', state: 'implemented', live: 'api' },
    { name: 'Identity', tech: 'Unconfigured · fail-closed', owns: 'No identity provider is connected; protected endpoints refuse anonymous calls', state: 'implemented', live: 'security' },
    { name: 'Database', tech: 'Relational · versioned migrations', owns: 'Schema migrations reported in live status', state: 'implemented', live: 'database' },
    { name: 'Containers', tech: 'Docker', owns: 'Reproducible build and run images', state: 'pending' },
    { name: 'Business engines', tech: 'Rules · documents · covenants', owns: 'Contractual monitoring logic', state: 'planned' },
  ];

  constructor() { this.store.ensureLoaded(); }

  /** Runtime badge derived only from the live status response; never assumed. */
  protected liveBadge(kind: 'api' | 'database' | 'security'): Badge {
    const s = this.store.status();
    if (s.state === 'loading') return { tone: 'neutral', text: 'Checking' };
    if (s.state === 'error') return { tone: 'bad', text: kind === 'api' ? 'Unreachable now' : 'Unknown (API down)' };
    if (kind === 'api') return { tone: 'ok', text: 'Responding now' };
    if (kind === 'database') return { tone: toneFor(s.value.database), text: 'DB ' + s.value.database + ' · ' + s.value.migrations + ' migration' + (s.value.migrations === 1 ? '' : 's') };
    return { tone: 'info', text: s.value.securityMode };
  }
}
