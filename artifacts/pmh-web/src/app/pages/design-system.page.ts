import { Component, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatButtonModule } from '@angular/material/button';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatTooltipModule } from '@angular/material/tooltip';
import { RouterLink } from '@angular/router';
import type { DiagnosticInput } from '../core/api/generated';

export const DIAGNOSTIC_LABEL_MAX = 80;

/** Builds the reactive form mirroring the generated DiagnosticInput contract (label: 1..80 chars). */
export function buildDiagnosticForm() {
  return new FormGroup({
    label: new FormControl('', { nonNullable: true, validators: [Validators.required, Validators.maxLength(DIAGNOSTIC_LABEL_MAX), Validators.pattern(/\S/)] }),
    environment: new FormControl<'development'>('development', { nonNullable: true }),
  });
}

@Component({
  selector: 'pmh-design-system',
  imports: [ReactiveFormsModule, MatButtonModule, MatFormFieldModule, MatInputModule, MatSelectModule, MatTooltipModule, RouterLink],
  styles: `
    .sw { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 10px; }
    .sw figure { margin: 0; border: 1px solid var(--pmh-rule); border-radius: 4px; overflow: hidden; background: var(--pmh-surface); }
    .sw .c { height: 56px; border-bottom: 1px solid var(--pmh-rule); }
    .sw figcaption { padding: 8px 10px; font-size: 12px; }
    .sw figcaption code { display: block; color: var(--pmh-ink-3); font-size: 11px; }
    .type div { display: grid; grid-template-columns: 150px 1fr; gap: 12px; align-items: baseline; padding: 10px 14px; border-bottom: 1px dashed var(--pmh-rule); }
    .type div:last-child { border-bottom: 0; }
    .type code { font-size: 11px; color: var(--pmh-ink-3); }
    .row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
    form { display: grid; gap: 4px; max-width: 520px; }
    .out { font: 12.5px/1.6 var(--pmh-mono); background: var(--pmh-ink); color: #e3ece9; padding: 12px 14px; border-radius: 4px; margin: 0; white-space: pre-wrap; min-height: 120px; }
    .hint { font-size: 12.5px; color: var(--pmh-ink-3); }
    @media (max-width: 600px) { .type div { grid-template-columns: 1fr; } }
  `,
  template: `
    <div class="page">
      <p class="eyebrow">05 · Design system</p>
      <h1 class="page-title">Foundation tokens</h1>
      <p class="lede">The Vault palette: deep ink-teal for structure, a single brass accent for focus and the current position, paper neutrals for long reading sessions. Status colour is reserved for real system state and never used for decoration.</p>

      <h2 class="section-title">Colour</h2>
      <div class="sw">
        @for (t of tokens; track t.v) {
          <figure><div class="c" [style.background]="'var(' + t.v + ')'"></div><figcaption>{{ t.n }}<code>{{ t.v }}</code></figcaption></figure>
        }
      </div>

      <h2 class="section-title">Type</h2>
      <div class="panel type">
        <div><code>Serif 600 · display</code><span style="font:600 28px var(--pmh-serif)">Contractual monitoring</span></div>
        <div><code>Sans 600 · heading</code><span style="font:600 16px var(--pmh-sans)">Foundation exit gate</span></div>
        <div><code>Sans 400 · body</code><span>Status values are rendered exactly as the API returns them.</span></div>
        <div><code>Mono 500 · label</code><span style="font:500 11px var(--pmh-mono);letter-spacing:.12em;text-transform:uppercase;color:var(--pmh-brass)">Phase 0 · Development</span></div>
        <div><code>Mono 400 · data</code><span class="mono">GET /api/v1/platform/status</span></div>
      </div>

      <h2 class="section-title">Status language</h2>
      <div class="panel panel-body">
        <div class="row">
          <span class="chip ok">Verified live</span>
          <span class="chip warn">Pending verification</span>
          <span class="chip bad">Failed or unreachable</span>
          <span class="chip neutral">Not started / unknown</span>
          <span class="chip info">Informational</span>
        </div>
        <p class="hint">Unknown backend words map to neutral, never to green. A green chip always means a live check returned a positive result.</p>
      </div>

      <h2 class="section-title">Actions</h2>
      <div class="panel panel-body row">
        <button mat-flat-button type="button" (click)="note.set('Primary action pressed')">Primary</button>
        <button mat-stroked-button type="button" (click)="note.set('Secondary action pressed')">Secondary</button>
        <button mat-button type="button" matTooltip="Text actions are for low-emphasis navigation" (click)="note.set('Text action pressed')">Text</button>
        <button mat-flat-button type="button" disabled>Disabled</button>
        <a class="btn" routerLink="/documentation">Native link button</a>
        @if (note()) { <span class="hint" aria-live="polite">{{ note() }}</span> }
      </div>

      <h2 class="section-title">Reactive form · DiagnosticInput contract</h2>
      <div class="grid-2">
        <section class="panel panel-body">
          <form [formGroup]="form" (ngSubmit)="submit()" novalidate>
            <mat-form-field appearance="outline">
              <mat-label>Diagnostic label</mat-label>
              <input matInput formControlName="label" [maxlength]="max + 20" autocomplete="off" />
              <mat-hint align="end">{{ form.controls.label.value.length }} / {{ max }}</mat-hint>
              @if (form.controls.label.hasError('required') || form.controls.label.hasError('pattern')) { <mat-error>A label is required.</mat-error> }
              @if (form.controls.label.hasError('maxlength')) { <mat-error>Maximum {{ max }} characters.</mat-error> }
            </mat-form-field>
            <mat-form-field appearance="outline">
              <mat-label>Environment</mat-label>
              <mat-select formControlName="environment">
                <mat-option value="development">Development</mat-option>
              </mat-select>
              <mat-hint>Only development exists in Phase 0.</mat-hint>
            </mat-form-field>
            <div class="row" style="margin-top:8px">
              <button mat-flat-button type="submit">Validate payload</button>
              <button mat-stroked-button type="button" (click)="reset()">Reset</button>
            </div>
          </form>
        </section>
        <section class="panel panel-body">
          <p class="hint" style="margin-top:0">Validation mirrors <code>DiagnosticInput</code> from the generated contract (1 to 80 characters). The payload is built locally and not sent.</p>
          <pre class="out" aria-live="polite">{{ output() }}</pre>
        </section>
      </div>
    </div>
  `,
})
export class DesignSystemPage {
  protected readonly max = DIAGNOSTIC_LABEL_MAX;
  protected readonly form = buildDiagnosticForm();
  protected readonly note = signal('');
  protected readonly output = signal('// Submit the form to see the contract payload');
  protected readonly tokens = [
    { n: 'Vault', v: '--pmh-vault' }, { n: 'Vault 2', v: '--pmh-vault-2' }, { n: 'Vault tint', v: '--pmh-vault-tint' },
    { n: 'Brass', v: '--pmh-brass' }, { n: 'Brass tint', v: '--pmh-brass-tint' }, { n: 'Ink', v: '--pmh-ink' },
    { n: 'Paper', v: '--pmh-paper' }, { n: 'Surface', v: '--pmh-surface' }, { n: 'Rule', v: '--pmh-rule' },
    { n: 'OK', v: '--pmh-ok' }, { n: 'Warn', v: '--pmh-warn' }, { n: 'Bad', v: '--pmh-bad' },
  ];

  protected submit(): void {
    this.form.markAllAsTouched();
    if (this.form.invalid) { this.output.set('// Invalid: fix the highlighted fields'); return; }
    const payload: DiagnosticInput = { label: this.form.controls.label.value.trim() };
    this.output.set('// Valid DiagnosticInput\n' + JSON.stringify(payload, null, 2));
  }

  protected reset(): void { this.form.reset(); this.output.set('// Submit the form to see the contract payload'); }
}
