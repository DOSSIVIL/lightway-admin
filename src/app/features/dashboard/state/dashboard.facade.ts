import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../core/http/api-error';
import type { DashboardOverview } from '../models/dashboard.model';
import type {
  RegistrationPeriod,
  UserRegistrationPoint,
} from '../../users/models/users.model';
import { DashboardApi } from '../data-access/dashboard.api';

@Injectable({ providedIn: 'root' })
export class DashboardFacade {
  private readonly api = inject(DashboardApi);
  readonly overview = signal<DashboardOverview | null>(null);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly registrationPeriod = signal<RegistrationPeriod>('month');
  readonly registrationStats = signal<UserRegistrationPoint[]>([]);
  readonly registrationLoading = signal(true);
  readonly registrationError = signal('');
  private registrationRequestId = 0;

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

  async loadRegistrationStats(
    period: RegistrationPeriod = this.registrationPeriod(),
  ): Promise<void> {
    const requestId = ++this.registrationRequestId;
    this.registrationPeriod.set(period);
    this.registrationStats.set([]);
    this.registrationLoading.set(true);
    this.registrationError.set('');

    try {
      const response = await firstValueFrom(
        this.api.getRegistrationStats(period),
      );
      if (requestId === this.registrationRequestId) {
        this.registrationStats.set(response.data);
      }
    } catch (error) {
      if (requestId === this.registrationRequestId) {
        this.registrationError.set(
          getApiErrorMessage(
            error,
            'Impossible de charger l’historique des créations.',
          ),
        );
      }
    } finally {
      if (requestId === this.registrationRequestId) {
        this.registrationLoading.set(false);
      }
    }
  }
}