import { inject, Injectable } from '@angular/core';
import { forkJoin, map } from 'rxjs';
import { UsersApi } from '../../users/data-access/users.api';
import type { RegistrationPeriod } from '../../users/models/users.model';
import type { DashboardOverview } from '../models/dashboard.model';

@Injectable({ providedIn: 'root' })
export class DashboardApi {
  private readonly usersApi = inject(UsersApi);

  getOverview() {
    return forkJoin({
      all: this.usersApi.list({ page: 1, limit: 5 }),
      active: this.usersApi.list({ page: 1, limit: 1, status: 'ACTIVE' }),
      pending: this.usersApi.list({ page: 1, limit: 1, status: 'PENDING' }),
      suspended: this.usersApi.list({ page: 1, limit: 1, status: 'SUSPENDED' }),
    }).pipe(
      map(
        ({ all, active, pending, suspended }): DashboardOverview => ({
          totalUsers: all.meta.total,
          activeUsers: active.meta.total,
          pendingUsers: pending.meta.total,
          suspendedUsers: suspended.meta.total,
          recentUsers: all.data,
        }),
      ),
    );
  }

  getRegistrationStats(period: RegistrationPeriod) {
    return this.usersApi.getRegistrationStats(period);
  }

  exportRegistrationWorkbook(period: RegistrationPeriod) {
    return this.usersApi.exportRegistrationWorkbook(period);
  }
}