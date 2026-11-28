import { Component, computed, effect, inject, input, signal } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { toSignal } from '@angular/core/rxjs-interop';
import { Subscription, startWith } from 'rxjs';
import { PlatformApiService } from '../core/api/platform-api.service';
import { LoadState, toLoadState } from '../core/api/load-state';
import { DOC_CATALOG, DOC_GROUPS, isKnownDoc } from '../core/docs/doc-catalog';
import { renderMarkdown } from '../shared/markdown';

@Component({
  selector: 'pmh-documentation',
  imports: [RouterLink, ReactiveFormsModule],
  templateUrl: './documentation.page.html',
  styleUrl: './documentation.page.scss',
})
export class DocumentationPage {
  private readonly api = inject(PlatformApiService);
  private readonly router = inject(Router);
  private sub?: Subscription;

  /** Bound from the :name route param. */
  readonly name = input<string>();
  protected readonly groups = DOC_GROUPS;
  protected readonly filter = new FormControl('', { nonNullable: true });
  private readonly query = toSignal(this.filter.valueChanges.pipe(startWith('')), { initialValue: '' });
  protected readonly visible = computed(() => {
    const q = this.query().trim().toLowerCase();
    return DOC_CATALOG.filter((d) => !q || d.title.toLowerCase().includes(q) || d.name.toLowerCase().includes(q));
  });
  protected readonly selected = computed(() => (isKnownDoc(this.name()) ? this.name()! : null));
  protected readonly unknown = computed(() => !!this.name() && !this.selected());
  protected readonly doc = signal<LoadState<string>>({ state: 'loading' });
  protected readonly rendered = computed(() => {
    const d = this.doc();
    return d.state === 'ok' ? renderMarkdown(d.value) : null;
  });
  protected readonly entry = computed(() => DOC_CATALOG.find((d) => d.name === this.selected()));

  constructor() {
    effect(() => {
      const n = this.selected();
      if (n) this.load(n);
    });
  }

  protected inGroup(g: string) { return this.visible().filter((d) => d.group === g); }

  protected load(name: string): void {
    this.sub?.unsubscribe();
    this.sub = toLoadState(this.api.documentation(name)).subscribe((s) => this.doc.set(s));
  }

  protected selectFromMenu(value: string): void {
    if (value) this.router.navigate(['/documentation', value]);
  }

  protected errorText() { const d = this.doc(); return d.state === 'error' ? d.message : ''; }
  protected lineCount() { const d = this.doc(); return d.state === 'ok' ? d.value.split('\n').length : 0; }
  protected all = DOC_CATALOG;

  protected jump(id: string): void {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
