import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../core/http/api-error';
import type {
  AdminRole,
  PermissionRecord,
} from '../models/role.model';
import { RolesApi } from '../data-access/roles.api';

@Injectable({ providedIn: 'root' })
export class RolesFacade {
  private readonly api = inject(RolesApi);

  readonly roles = signal<AdminRole[]>([]);
  readonly permissions = signal<PermissionRecord[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const [roles, permissions] = await Promise.all([
        firstValueFrom(this.api.list()),
        firstValueFrom(this.api.listPermissions()),
      ]);
      this.roles.set(roles);
      this.permissions.set(permissions);
    } catch (error) {
      this.error.set(
        getApiErrorMessage(error, 'Impossible de charger les rôles.'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
