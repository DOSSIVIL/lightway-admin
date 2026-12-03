import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { AuthService } from '../../../../core/auth/auth.service';
import { decodeAccessToken } from '../../../../core/auth/token-claims';
import {
  diffPermissions,
  isRoleEditable,
  toggleDomain,
  togglePermission,
} from '../../models/permission-edit';
import { RoleAssign } from '../../components/role-assign/role-assign';
import { RoleCreate } from '../../components/role-create/role-create';
import { buildPermissionMatrix, type MatrixGroup } from '../../models/permission-matrix';
import { maxCreatableLevel } from '../../models/role-assign';
import type { AdminRole } from '../../models/role.model';
import { RolesFacade } from '../../state/roles.facade';

/** Les trois parties de la page (remarque de Dossivil, 03/12/2026). */
export type RolesTab = 'create' | 'overview' | 'assign';

interface TabDef {
  key: RolesTab;
  label: string;
  short: string;
  icon: string;
}

const TABS: readonly TabDef[] = [
  { key: 'create', label: 'Créer un rôle', short: 'Créer', icon: 'add_moderator' },
  { key: 'overview', label: 'Vue d’ensemble', short: 'Vue', icon: 'table_view' },
  { key: 'assign', label: 'Attribuer un rôle', short: 'Attribuer', icon: 'manage_accounts' },
];

@Component({
  imports: [RoleCreate, RoleAssign],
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
  protected readonly claims = computed(() => decodeAccessToken(this.auth.accessToken));
  private readonly has = (permission: string) => this.claims()?.permissions.includes(permission) ?? false;
  /** Seuls les comptes ayant `permission:assign` voient les boutons d'édition. */
  protected readonly canEdit = computed(() => this.has('permission:assign'));
  protected readonly actorRoles = computed(() => this.claims()?.roles ?? []);
  protected readonly actorPermissions = computed(() => this.claims()?.permissions ?? []);
  protected readonly isSuperAdmin = computed(() => this.actorRoles().includes('SUPER_ADMIN'));
  protected readonly maxLevel = computed(() => maxCreatableLevel(this.actorRoles()));

  /** Onglets visibles selon les droits du compte ; la vue d'ensemble est toujours là. */
  protected readonly tabs = computed(() =>
    TABS.filter(tab =>
      tab.key === 'create' ? this.has('role:create')
        : tab.key === 'assign' ? this.has('user:read') && this.has('user:assign_role')
          : true,
    ),
  );
  protected readonly tab = signal<RolesTab>('overview');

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

  protected selectTab(key: RolesTab): void {
    if (this.editingId() || key === this.tab()) return;
    this.tab.set(key);
  }

  /** Flèches gauche / droite, Début, Fin : navigation au clavier entre les onglets. */
  protected onTabKey(event: KeyboardEvent): void {
    const keys = this.tabs().map(t => t.key);
    const i = keys.indexOf(this.tab());
    const next =
      event.key === 'ArrowRight' ? keys[(i + 1) % keys.length]
        : event.key === 'ArrowLeft' ? keys[(i - 1 + keys.length) % keys.length]
          : event.key === 'Home' ? keys[0]
            : event.key === 'End' ? keys[keys.length - 1]
              : null;
    if (!next) return;
    event.preventDefault();
    this.selectTab(next);
    (document.getElementById(`tab-${next}`) as HTMLElement | null)?.focus();
  }

  /** Rôle créé : on montre sa colonne dans la vue d'ensemble. */
  protected onCreated(): void {
    this.tab.set('overview');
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
