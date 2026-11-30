import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../core/http/api-error';
import type { DashboardOverview } from '../models/dashboard.model';
import { DashboardApi } from '../data-access/dashboard.api';

@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly api = inject(DashboardApi);
  readonly overview = signal<DashboardOverview | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      this.overview.set(await firstValueFrom(this.api.getOverview()));
    } catch (error) {
      this.error.set(
        getApiErrorMessage(error, 'Impossible de charger les indicateurs.'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}