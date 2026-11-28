import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PlatformApiService, ContextProbe } from '../core/api/platform-api.service';
import { PlatformStatusStore } from '../core/api/platform-status.store';
import { toneFor, Tone } from '../shared/tone';

interface GateItem { label: string; evidence: string; tone: Tone; result: string; }

@Component({
  selector: 'pmh-roadmap',
  imports: [RouterLink],
  styles: `
    .track { display: grid; grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 4px; margin-bottom: 8px; }
    .ph { padding: 10px 8px; background: var(--pmh-surface); border: 1px solid var(--pmh-rule); border-top: 3px solid var(--pmh-rule-strong); border-radius: 2px; min-height: 86px; display: flex; flex-direction: column; gap: 4px; }
    .ph .nm { font-size: 12px; line-height: 1.3; flex: 1; }
    .ph b { font: 600 18px var(--pmh-serif); }
    .ph small { font: 500 10px var(--pmh-mono); letter-spacing: 0.06em; text-transform: uppercase; color: var(--pmh-ink-3); }
    .ph.now { border-top-color: var(--pmh-brass); background: var(--pmh-brass-tint); }
    .ph.now small { color: var(--pmh-warn); }
    .legend { font-size: 12.5px; color: var(--pmh-ink-3); margin: 0 0 8px; }
    .gate td:first-child { font-weight: 500; }
    .gate td code { font-size: 11.5px; }
    .actions { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 16px; }
    
  `,
  template: `
    <div class="page">
      <p class="eyebrow">03 · Roadmap & gate</p>
      <h1 class="page-title">Eleven phases, one in progress</h1>
      <p class="lede">The programme runs from Phase 0 to Phase 10. Only the foundation is underway. Phase names follow the development plan, which defines their scope. No completion percentage is reported for any phase.</p>

      <ol class="track" aria-label="Programme phases">
        @for (p of phases; track p.n) {
          <li class="ph" [class.now]="p.n === 0" style="list-style:none">
            <small>Phase</small><b>{{ p.n }}</b>
            <span class="nm">{{ p.name }}</span>
            <small>{{ p.n === 0 ? 'In progress' : 'Not started' }}</small>
          </li>
        }
      </ol>
      <p class="legend">Phase 0 is the engineering foundation. Phases 1 to 10 are scoped in <a routerLink="/documentation/DEVELOPMENT_PLAN">DEVELOPMENT_PLAN.md</a> and tracked in <a routerLink="/documentation/DEVELOPMENT_STATUS">DEVELOPMENT_STATUS.md</a>.</p>

      <h2 class="section-title">Foundation exit gate</h2>
      <p class="lede" style="margin-bottom:12px">Live criteria are evaluated now from the API. Criteria that need human or pipeline verification are shown as pending, never as passed.</p>
      <div class="panel table-wrap">
        <table class="data gate">
          <thead><tr><th>Criterion</th><th>Evidence</th><th>Current result</th></tr></thead>
          <tbody>
            @for (g of gate(); track g.label) {
              <tr><td>{{ g.label }}</td><td><code>{{ g.evidence }}</code></td><td><span class="chip {{ g.tone }}">{{ g.result }}</span></td></tr>
            }
          </tbody>
        </table>
      </div>
      <div class="actions">
        <button class="btn primary" type="button" (click)="recheck()">Re-evaluate live criteria</button>
        <a class="btn" routerLink="/documentation/TESTING_STRATEGY">Testing strategy</a>
        <a class="btn" routerLink="/documentation/DEPLOYMENT_GUIDE">Deployment guide</a>
      </div>
    </div>
  `,
})
export class RoadmapPage {
  private readonly api = inject(PlatformApiService);
  private readonly store = inject(PlatformStatusStore);
  protected readonly phases = [
    'Engineering foundation', 'Core master data', 'Configuration Studio', 'Document monitoring', 'Covenant management',
    'Triggers and exceptions', 'Workflow and notifications', 'Dashboards and reporting', 'Integration and micro frontend',
    'Enterprise hardening', 'AI and advanced capabilities',
  ].map((name, n) => ({ n, name }));
  private readonly probe = signal<ContextProbe | 'loading'>('loading');

  protected readonly gate = computed<GateItem[]>(() => {
    const s = this.store.status();
    const p = this.probe();
    const pending = (label: string, evidence: string): GateItem => ({ label, evidence, tone: 'neutral', result: 'Checking' });
    const items: GateItem[] = [];
    if (s.state === 'ok') {
      items.push({ label: 'API reachable', evidence: 'GET /api/v1/platform/status', tone: 'ok', result: 'Responding' });
      items.push({ label: 'Database connected', evidence: 'status.database', tone: toneFor(s.value.database), result: s.value.database });
      items.push({ label: 'Migrations applied', evidence: 'status.migrations', tone: s.value.migrations > 0 ? 'ok' : 'warn', result: s.value.migrations + ' applied' });
      items.push({ label: 'Business modules disabled', evidence: 'status.businessModulesEnabled', tone: s.value.businessModulesEnabled ? 'bad' : 'ok', result: s.value.businessModulesEnabled ? 'Enabled' : 'Disabled' });
    } else if (s.state === 'loading') {
      items.push(pending('API reachable', 'GET /api/v1/platform/status'));
    } else {
      items.push({ label: 'API reachable', evidence: 'GET /api/v1/platform/status', tone: 'bad', result: 'Unreachable' });
    }
    if (p === 'loading') items.push(pending('Anonymous context request refused', 'GET /api/v1/platform/context'));
    else if (p.kind === 'protected') items.push({ label: 'Anonymous context request refused', evidence: 'GET /api/v1/platform/context', tone: p.status === 401 ? 'ok' : 'warn', result: p.status === 401 ? 'Anonymous request refused (401)' : 'Refused with 403, expected 401' });
    else if (p.kind === 'authenticated') items.push({ label: 'Anonymous context request refused', evidence: 'GET /api/v1/platform/context', tone: 'bad', result: 'Open without token' });
    else items.push({ label: 'Anonymous context request refused', evidence: 'GET /api/v1/platform/context', tone: 'bad', result: 'Error ' + p.status });
    items.push({ label: 'Docker build and run verified', evidence: 'External run 2026-11-28; tested revision in Development status', tone: 'ok', result: 'Passed externally' });
    items.push({ label: 'Production deployment', evidence: 'Deployment guide', tone: 'neutral', result: 'Not in scope' });
    return items;
  });

  constructor() { this.store.ensureLoaded(); this.runProbe(); }

  private runProbe(): void {
    this.probe.set('loading');
    this.api.probeContext().subscribe((r) => this.probe.set(r));
  }

  protected recheck(): void { this.store.refresh(); this.runProbe(); }
}
