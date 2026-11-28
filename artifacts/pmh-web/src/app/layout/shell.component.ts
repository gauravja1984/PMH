import { Component, computed, inject, signal } from '@angular/core';
import { NavigationEnd, Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MatTooltipModule } from '@angular/material/tooltip';
import { filter } from 'rxjs';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { PlatformStatusStore } from '../core/api/platform-status.store';

interface NavItem { path: string; label: string; code: string; exact?: boolean; }

@Component({
  selector: 'pmh-shell',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, MatTooltipModule],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.scss',
})
export class ShellComponent {
  protected readonly store = inject(PlatformStatusStore);
  protected readonly navOpen = signal(false);
  protected readonly nav: NavItem[] = [
    { path: '/', label: 'Foundation overview', code: '00', exact: true },
    { path: '/architecture', label: 'Architecture', code: '01' },
    { path: '/documentation', label: 'Documentation', code: '02' },
    { path: '/roadmap', label: 'Roadmap & gate', code: '03' },
    { path: '/security', label: 'Security', code: '04' },
    { path: '/design-system', label: 'Design system', code: '05' },
  ];
  protected readonly apiLabel = computed(() => {
    const s = this.store.status();
    if (s.state === 'loading') return { cls: 'neutral', text: 'API checking' };
    if (s.state === 'error') return { cls: 'bad', text: 'API unreachable' };
    return s.value.database?.toLowerCase() === 'up' || s.value.database?.toLowerCase() === 'ok'
      ? { cls: 'ok', text: 'API live' }
      : { cls: 'warn', text: 'API live · DB ' + s.value.database };
  });

  constructor() {
    this.store.ensureLoaded();
    inject(Router).events.pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed())
      .subscribe(() => this.navOpen.set(false));
  }
}
