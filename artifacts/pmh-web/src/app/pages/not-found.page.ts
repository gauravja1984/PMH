import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

@Component({
  selector: 'pmh-not-found',
  imports: [RouterLink],
  styles: `.code { font: 600 72px/1 var(--pmh-serif); color: var(--pmh-rule-strong); margin: 0 0 8px; } .actions { display: flex; gap: 8px; flex-wrap: wrap; }`,
  template: `
    <div class="page">
      <p class="code" aria-hidden="true">404</p>
      <p class="eyebrow">Route not found</p>
      <h1 class="page-title">Nothing is registered at <code>{{ path }}</code></h1>
      <p class="lede">Phase 0 exposes only foundation routes. Business screens such as covenants, documents or portfolios do not exist yet, so links to them resolve here.</p>
      <div class="actions">
        <a class="btn primary" routerLink="/">Foundation overview</a>
        <a class="btn" routerLink="/roadmap">See when modules arrive</a>
      </div>
    </div>
  `,
})
export class NotFoundPage {
  protected readonly path = inject(Router).url;
}
