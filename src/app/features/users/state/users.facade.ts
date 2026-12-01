import { inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../core/http/api-error';
import { NotificationService } from '../../../core/services/notification.service';
import type {
  CreateUserRequest,
  RoleRecord,
  UpdateUserRequest,
  UserRecord,
  UserStatus,
  UsersQuery,
} from '../models/users.model';
import { UsersApi } from '../data-access/users.api';

const INITIAL_QUERY: UsersQuery = { page: 1, limit: 10, search: '', role: '', status: '' };

@Injectable({ providedIn: 'root' })
export class UsersFacade {
  private readonly api = inject(UsersApi);
  private readonly notifications = inject(NotificationService);

  readonly users = signal<UserRecord[]>([]);
  readonly roles = signal<RoleRecord[]>([]);
  readonly query = signal<UsersQuery>({ ...INITIAL_QUERY });
  readonly meta = signal({ page: 1, limit: 10, total: 0, totalPages: 0 });
  readonly loading = signal(false);
  readonly saving = signal(false);
  readonly error = signal('');
  readonly rolesError = signal('');

  async load(): Promise<void> {
    this.loading.set(true);
    this.error.set('');
    try {
      const response = await firstValueFrom(this.api.list(this.query()));
      this.users.set(response.data);
      this.meta.set(response.meta);
    } catch (error) {
      this.error.set(getApiErrorMessage(error, 'Le chargement des utilisateurs a échoué.'));
    } finally {
      this.loading.set(false);
    }
  }

  async loadRoles(): Promise<void> {
    this.rolesError.set('');
    try {
      this.roles.set(await firstValueFrom(this.api.getRoles()));
    } catch (error) {
      this.rolesError.set(
        getApiErrorMessage(error, 'Impossible de charger les rôles.'),
      );
    }
  }

  async applyFilters(search: string, role: string, status: UserStatus | ''): Promise<void> {
    this.query.update((query) => ({ ...query, page: 1, search, role, status }));
    await this.load();
  }

  async goToPage(page: number): Promise<void> {
    if (page < 1 || page > this.meta().totalPages) {
      return;
    }
    this.query.update((query) => ({ ...query, page }));
    await this.load();
  }

  async create(request: CreateUserRequest): Promise<boolean> {
    this.saving.set(true);
    try {
      const user = await firstValueFrom(this.api.create(request));
      try {
        await firstValueFrom(this.api.sendWelcome(user.id, request.password));
        this.notifications.success(
          'Le compte a été créé et le courriel de bienvenue a été envoyé.',
        );
      } catch (error) {
        this.notifications.error(
          `Le compte a été créé, mais le courriel de bienvenue n’a pas pu être envoyé. ${getApiErrorMessage(error)}`,
        );
      }
      await this.load();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async update(id: string, request: UpdateUserRequest): Promise<boolean> {
    return this.mutate(
      () => this.api.update(id, request),
      'Les informations ont été mises à jour.',
    );
  }

  async remove(user: UserRecord): Promise<boolean> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.delete(user.id));
      this.notifications.success('Le compte a été supprimé.');
      await this.load();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async changeStatus(
    user: UserRecord,
    status: Extract<UserStatus, 'ACTIVE' | 'SUSPENDED'>,
  ): Promise<boolean> {
    return this.mutate(
      () => this.api.setStatus(user.id, status),
      status === 'ACTIVE' ? 'Le compte est activé.' : 'Le compte est suspendu.',
    );
  }

  async assignRole(user: UserRecord, roleCode: string): Promise<boolean> {
    return this.mutate(
      () => this.api.assignRole(user.id, roleCode),
      'Le rôle a été attribué.',
    );
  }

  /**
   * Remplace le rôle d'un compte : attribue le nouveau rôle PUIS retire
   * l'ancien (le backend exige au moins un rôle par compte).
   */
  async changeRole(user: UserRecord, from: RoleRecord | undefined, to: RoleRecord): Promise<boolean> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.assignRole(user.id, to.code));
      if (from && from.code !== to.code) {
        try {
          await firstValueFrom(this.api.revokeRole(user.id, from.id));
        } catch (error) {
          this.notifications.error(
            `Le rôle ${to.label} a été ajouté, mais l’ancien rôle (${from.label}) n’a pas pu être retiré : ${getApiErrorMessage(error)}`,
          );
          await this.load();
          return false;
        }
      }
      this.notifications.success(`Rôle modifié : ${to.label}.`);
      await this.load();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error));
      await this.load();
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  async revokeRole(user: UserRecord, roleId: string): Promise<boolean> {
    this.saving.set(true);
    try {
      await firstValueFrom(this.api.revokeRole(user.id, roleId));
      this.notifications.success('Le rôle a été retiré.');
      await this.load();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }

  private async mutate(
    operation: () => ReturnType<UsersApi['create']>,
    successMessage: string,
  ): Promise<boolean> {
    this.saving.set(true);
    try {
      await firstValueFrom(operation());
      this.notifications.success(successMessage);
      await this.load();
      return true;
    } catch (error) {
      this.notifications.error(getApiErrorMessage(error));
      return false;
    } finally {
      this.saving.set(false);
    }
  }
}