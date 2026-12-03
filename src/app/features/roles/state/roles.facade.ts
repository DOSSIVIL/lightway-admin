import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../core/http/api-error';
import { NotificationService } from '../../../core/services/notification.service';
import type {
  AdminRole,
  PermissionRecord,
} from '../models/role.model';
import { RolesApi } from '../data-access/roles.api';
import type { CreateRoleRequest } from '../models/role-form';

@Injectable({ providedIn: 'root' })
export class RolesFacade {
  private readonly api = inject(RolesApi);
  private readonly notifications = inject(NotificationService);

  readonly roles = signal<AdminRole[]>([]);
  readonly permissions = signal<PermissionRecord[]>([]);
  readonly loading = signal(false);
  readonly error = signal('');
  readonly saving = signal(false);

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

  /** Crée un rôle ; il apparaît aussitôt dans la vue d'ensemble (trié par poids). */
  async createRole(request: CreateRoleRequest): Promise<AdminRole | null> {
    this.saving.set(true);
    try {
      const created = await firstValueFrom(this.api.create(request));
      this.roles.update(roles => [...roles, created].sort((a, b) => b.level - a.level));
      this.notifications.success(`Rôle ${created.label} créé.`);
      return created;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Le rôle n’a pas pu être créé.'));
      return null;
    } finally {
      this.saving.set(false);
    }
  }

  /** Enregistre les droits cochés d'un rôle ; met à jour la ligne en place. */
  async savePermissions(role: AdminRole, permissionCodes: string[]): Promise<boolean> {
    this.saving.set(true);
    try {
      const updated = await firstValueFrom(this.api.replacePermissions(role.id, permissionCodes));
      this.roles.update(roles => roles.map(r => (r.id === updated.id ? updated : r)));
      this.notifications.success(`Droits du rôle ${role.label} enregistrés.`);
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error, 'Les droits n’ont pas pu être enregistrés.'));
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}
