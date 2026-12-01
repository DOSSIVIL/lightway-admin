import { DatePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { RoleChangeDialog } from '../../components/role-change-dialog/role-change-dialog';
import { UsersFacade } from '../../state/users.facade';
import {
  RoleRecord,
  SYSTEM_ROLE_OPTIONS,
  UserRecord,
  UserStatus,
} from '../../models/users.model';

interface UserFormValue {
  name: string;
  email: string;
  password: string;
  roleCode: string;
}

@Component({
  imports: [DatePipe, FormsModule, RoleChangeDialog],
  selector: 'lw-users-list',
  styleUrl: './users-list.scss',
  templateUrl: './users-list.html',
})
export class UsersList implements OnInit {
  protected readonly vm = inject(UsersFacade);
  protected readonly auth = inject(AuthService);
  protected readonly modal = signal<'create' | 'edit' | 'roles' | null>(null);
  protected readonly activeUser = signal<UserRecord | null>(null);
  protected readonly deleteTarget = signal<UserRecord | null>(null);
  protected readonly systemRoles = SYSTEM_ROLE_OPTIONS;
  protected searchText = '';
  protected filterRole = '';
  protected filterStatus: UserStatus | '' = '';
  protected form: UserFormValue = this.emptyForm();
  protected assignedRole = '';
  private readonly route = inject(ActivatedRoute);

  ngOnInit(): void {
    this.searchText = this.route.snapshot.queryParamMap.get('search') ?? '';
    void this.vm.applyFilters(this.searchText, '', '');
    void this.vm.loadRoles();
    this.route.queryParamMap.subscribe((params) => {
      const search = params.get('search') ?? '';
      if (search !== this.searchText) {
        this.searchText = search;
        this.applyFilters();
      }
    });
  }

  protected get roleOptions(): readonly Pick<RoleRecord, 'code' | 'label'>[] {
    const roles = this.vm.roles();
    return roles.length > 0 ? roles : SYSTEM_ROLE_OPTIONS;
  }

  protected get pageNumbers(): number[] {
    const { page, totalPages } = this.vm.meta();
    const start = Math.max(1, page - 2);
    const end = Math.min(totalPages, page + 2);
    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  }

  protected min(left: number, right: number): number {
    return Math.min(left, right);
  }

  protected applyFilters(): void {
    void this.vm.applyFilters(
      this.searchText,
      this.filterRole,
      this.filterStatus,
    );
  }

  protected isCurrentUser(user: UserRecord): boolean {
    return (
      user.email.trim().toLowerCase() ===
      this.auth.session()?.email.trim().toLowerCase()
    );
  }

  protected openCreate(): void {
    this.activeUser.set(null);
    this.form = {
      ...this.emptyForm(),
      roleCode: this.roleOptions[0]?.code ?? '',
    };
    this.modal.set('create');
  }

  protected openEdit(user: UserRecord): void {
    this.activeUser.set(user);
    this.form = {
      name: user.name,
      email: user.email,
      password: '',
      roleCode: '',
    };
    this.modal.set('edit');
  }

  protected async saveUser(): Promise<void> {
    const editing = this.activeUser();
    const success = editing
      ? await this.vm.update(editing.id, {
          name: this.form.name,
          email: this.form.email,
          ...(this.form.password ? { password: this.form.password } : {}),
        })
      : await this.vm.create({
          name: this.form.name,
          email: this.form.email,
          password: this.form.password,
          roleCode: this.form.roleCode,
        });

    if (success) {
      this.form = this.emptyForm();
      this.closeModal();
    }
  }

  protected async confirmDelete(): Promise<void> {
    const user = this.deleteTarget();
    if (user && !this.isCurrentUser(user) && (await this.vm.remove(user))) {
      this.deleteTarget.set(null);
    }
  }

  protected requestDelete(user: UserRecord): void {
    if (!this.isCurrentUser(user)) {
      this.deleteTarget.set(user);
    }
  }

  protected cancelDelete(): void {
    this.deleteTarget.set(null);
  }

  protected async toggleStatus(user: UserRecord): Promise<void> {
    if (this.isCurrentUser(user)) {
      return;
    }
    await this.vm.changeStatus(
      user,
      user.status === 'SUSPENDED' ? 'ACTIVE' : 'SUSPENDED',
    );
  }

  protected openRoles(user: UserRecord): void {
    if (this.isCurrentUser(user)) {
      return;
    }
    this.activeUser.set(user);
    this.assignedRole = this.roleOptions[0]?.code ?? '';
    this.modal.set('roles');
  }

  protected async assignRole(): Promise<void> {
    const user = this.activeUser();
    if (user && this.assignedRole && (await this.vm.assignRole(user, this.assignedRole))) {
      this.closeModal();
    }
  }

  /** Fenêtre « Modifier le rôle d'un compte » : nouveau rôle, puis retrait de l'ancien. */
  protected async changeRole(user: UserRecord, from: RoleRecord | undefined, to: RoleRecord): Promise<void> {
    if (await this.vm.changeRole(user, from, to)) {
      this.closeModal();
    }
  }

  protected async revokeRole(user: UserRecord, roleCode: string): Promise<void> {
    if (this.isCurrentUser(user)) {
      return;
    }
    const role = this.vm.roles().find((item) => item.code === roleCode);
    if (!role) {
      return;
    }
    if (
      window.confirm(
        `Retirer le rôle ${role.label} de ${user.name} ?`,
      )
    ) {
      await this.vm.revokeRole(user, role.id);
    }
  }

  protected closeModal(): void {
    this.modal.set(null);
    this.activeUser.set(null);
  }

  protected statusLabel(status: UserStatus): string {
    return {
      ACTIVE: 'Actif',
      PENDING: 'En attente',
      SUSPENDED: 'Suspendu',
    }[status];
  }

  private emptyForm(): UserFormValue {
    return { name: '', email: '', password: '', roleCode: '' };
  }
}
