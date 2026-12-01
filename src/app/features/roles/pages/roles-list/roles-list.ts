import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../../../core/auth/auth.service';
import { decodeAccessToken } from '../../../../core/auth/token-claims';
import {
  diffPermissions,
  isRoleEditable,
  toggleDomain,
  togglePermission,
} from '../../models/permission-edit';
import { buildPermissionMatrix, type MatrixGroup } from '../../models/permission-matrix';
import type { AdminRole } from '../../models/role.model';
import { RolesFacade } from '../../state/roles.facade';

@Component({
  host: { '(document:keydown.escape)': 'cancel()' },
  selector: 'lw-roles-list',
  styleUrl: './roles-list.scss',
  templateUrl: './roles-list.html',
})
export class RolesList implements OnInit {
  protected readonly vm = inject(RolesFacade);
  private readonly auth = inject(AuthService);

  /** Tableau permissions × rôles (maquette Figma « roles et permissions »). */
  protected readonly matrix = computed(() =>
    buildPermissionMatrix(this.vm.roles(), this.vm.permissions()),
  );
  /** Seuls les comptes ayant `permission:assign` voient les boutons d'édition. */
  protected readonly canEdit = computed(
    () => decodeAccessToken(this.auth.accessToken)?.permissions.includes('permission:assign') ?? false,
  );

  protected readonly editingId = signal<string | null>(null);
  protected readonly draft = signal<ReadonlySet<string>>(new Set());
  protected readonly editingRole = computed(() =>
    this.vm.roles().find(role => role.id === this.editingId()),
  );
  protected readonly diff = computed(() =>
    diffPermissions(this.editingRole()?.permissions ?? [], this.draft()),
  );
  protected readonly dirty = computed(() => this.diff().added.length + this.diff().removed.length > 0);

  protected readonly isRoleEditable = isRoleEditable;

  ngOnInit(): void {
    void this.vm.load();
  }

  protected startEdit(role: AdminRole): void {
    if (!this.canEdit() || !isRoleEditable(role) || this.editingId()) return;
    this.editingId.set(role.id);
    this.draft.set(new Set(role.permissions));
  }

  cancel(): void {
    if (this.vm.saving()) return;
    this.editingId.set(null);
    this.draft.set(new Set());
  }

  protected toggle(code: string): void {
    this.draft.update(draft => togglePermission(draft, code));
  }

  protected toggleGroup(group: MatrixGroup): void {
    this.draft.update(draft => toggleDomain(draft, group.rows.map(row => row.code)));
  }

  protected groupState(group: MatrixGroup): 'all' | 'some' | 'none' {
    const checked = group.rows.filter(row => this.draft().has(row.code)).length;
    return checked === 0 ? 'none' : checked === group.rows.length ? 'all' : 'some';
  }

  protected async save(): Promise<void> {
    const role = this.editingRole();
    if (!role || !this.dirty() || this.draft().size === 0) return;
    if (await this.vm.savePermissions(role, [...this.draft()].sort())) {
      this.editingId.set(null);
    }
  }
}
