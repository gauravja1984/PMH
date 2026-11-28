import { Injectable, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { LoadState, toLoadState } from './load-state';
import { PlatformApiService } from './platform-api.service';
import type { PlatformStatus } from './generated';

/** Single source of live platform status shared by the shell and pages. */
@Injectable({ providedIn: 'root' })
export class PlatformStatusStore {
  private readonly api = inject(PlatformApiService);
  private sub?: Subscription;
  readonly status = signal<LoadState<PlatformStatus>>({ state: 'loading' });
  readonly lastFetchedAt = signal<Date | null>(null);

  refresh(): void {
    this.sub?.unsubscribe();
    this.sub = toLoadState(this.api.status()).subscribe((s) => {
      this.status.set(s);
      if (s.state !== 'loading') this.lastFetchedAt.set(new Date());
    });
  }

  ensureLoaded(): void {
    if (!this.sub) this.refresh();
  }
}
