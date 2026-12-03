import { Component, computed, inject, input, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RoleChangeDialog } from '../../../users/components/role-change-dialog/role-change-dialog';
import { currentRoleOf } from '../../../users/models/role-change';
import type { RoleRecord, UserRecord, UserStatus } from '../../../users/models/users.model';
import { UsersFacade } from '../../../users/state/users.facade';
import { assignableRoles, isProtectedAccount } from '../../models/role-assign';
import { RolesFacade } from '../../state/roles.facade';

const STATUS_LABELS: Record<UserStatus, string> = {
  ACTIVE: 'Actif',
  PENDING: 'En attente',
  SUSPENDED: 'Suspendu',
};

/**
 * Onglet 3 « Attribuer un rôle » : liste des comptes existants (recherche,
 * filtre par rôle, pagination) et changement de rôle. Les administrateurs
 * sont visibles mais verrouillés. Instance de UsersFacade propre à l'onglet :
 * ses filtres ne se mélangent pas avec ceux de la page Utilisateurs.
 */
@Component({
  imports: [FormsModule, RoleChangeDialog],
  providers: [UsersFacade],
  selector: 'lw-role-assign',
  styleUrl: './role-assign.scss',
  templateUrl: './role-assign.html',
})
export class RoleAssign implements OnInit {
  protected readonly users = inject(UsersFacade);
  protected readonly roles = inject(RolesFacade);

  /** Rôles du compte connecté (jeton). */
  readonly actorRoles = input.required<readonly string[]>();
  /** Identifiant du compte connecté : il ne peut pas changer son propre rôle. */
  readonly actorId = input<string | null>(null);

  protected readonly search = signal('');
  protected readonly roleFilter = signal('');
  protected readonly target = signal<UserRecord | null>(null);

  protected readonly allRoles = computed<RoleRecord[]>(() => this.roles.roles());
  protected readonly choices = computed(() => assignableRoles(this.allRoles(), this.actorRoles()));
  /** Rôles de la fenêtre : ceux qu'on peut donner + le rôle actuel (pour le retirer). */
  protected readonly dialogRoles = computed(() => {
    const user = this.target();
    const current = user ? currentRoleOf(user, this.allRoles()) : undefined;
    return current && !this.choices().some(r => r.code === current.code)
      ? [...this.choices(), current]
      : this.choices();
  });
  protected readonly pages = computed(() =>
    Array.from({ length: this.users.meta().totalPages }, (_, i) => i + 1),
  );

  protected readonly isProtected = isProtectedAccount;
  private searchTimer: ReturnType<typeof setTimeout> | undefined;

  ngOnInit(): void {
    void this.users.load();
  }

  protected onSearch(value: string): void {
    this.search.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => void this.apply(), 300);
  }

  protected onRoleFilter(value: string): void {
    this.roleFilter.set(value);
    void this.apply();
  }

  private apply(): Promise<void> {
    return this.users.applyFilters(this.search().trim(), this.roleFilter(), '');
  }

  protected isSelf(user: UserRecord): boolean {
    return user.id === this.actorId();
  }

  protected lockReason(user: UserRecord): string | null {
    if (isProtectedAccount(user)) return 'Administrateur : rôle non modifiable';
    if (this.isSelf(user)) return 'Votre propre compte';
    return null;
  }

  protected initials(user: UserRecord): string {
    return user.name.split(/\s+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join('') || '?';
  }

  protected sortedRoles(user: UserRecord) {
    return [...user.roles].sort((a, b) => b.level - a.level);
  }

  protected statusLabel(status: UserStatus): string {
    return STATUS_LABELS[status] ?? status;
  }

  protected open(user: UserRecord): void {
    if (!this.lockReason(user)) this.target.set(user);
  }

  protected async confirm(change: { from: RoleRecord | undefined; to: RoleRecord }): Promise<void> {
    const user = this.target();
    if (!user) return;
    if (await this.users.changeRole(user, change.from, change.to)) this.target.set(null);
  }
}
