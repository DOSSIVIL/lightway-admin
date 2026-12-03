import { Component, computed, inject, input, output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { buildPermissionMatrix, type MatrixGroup } from '../../models/permission-matrix';
import {
  codeFromLabel,
  LEVEL_MAX,
  LEVEL_MIN,
  levelTier,
  toCreateRequest,
  validateRoleDraft,
  type RoleDraft,
} from '../../models/role-form';
import type { AdminRole } from '../../models/role.model';
import { toggleDomain, togglePermission } from '../../models/permission-edit';
import { RolesFacade } from '../../state/roles.facade';

/**
 * Onglet 1 « Créer un rôle » : identité du rôle, poids (10 à 100) et
 * ensemble de permissions, enregistrés en une seule fois.
 */
@Component({
  imports: [FormsModule],
  selector: 'lw-role-create',
  styleUrl: './role-create.scss',
  templateUrl: './role-create.html',
})
export class RoleCreate {
  protected readonly vm = inject(RolesFacade);

  /** Permissions du compte connecté (un ADMIN ne peut donner que les siennes). */
  readonly actorPermissions = input.required<readonly string[]>();
  readonly superAdmin = input(false);
  readonly maxLevel = input(LEVEL_MAX);
  /** Rôle créé : la page bascule sur la vue d'ensemble. */
  readonly created = output<AdminRole>();

  protected readonly LEVEL_MIN = LEVEL_MIN;
  protected readonly LEVEL_MAX = LEVEL_MAX;
  /** Repères de la règle du poids (rôles système). */
  protected readonly ticks = [10, 30, 50, 80, 100];

  protected readonly label = signal('');
  protected readonly code = signal('');
  /** Tant que le code n'a pas été modifié à la main, il suit le nom. */
  protected readonly codeTouched = signal(false);
  protected readonly description = signal('');
  protected readonly level = signal(20);
  protected readonly permissions = signal<ReadonlySet<string>>(new Set());
  protected readonly submitted = signal(false);
  protected readonly openGroups = signal<ReadonlySet<string>>(new Set());

  protected readonly groups = computed(() => buildPermissionMatrix([], this.vm.permissions()).groups);
  protected readonly tier = computed(() => levelTier(this.level()));
  protected readonly levelPercent = computed(
    () => ((this.level() - LEVEL_MIN) / (LEVEL_MAX - LEVEL_MIN)) * 100,
  );
  protected readonly templates = computed(() =>
    [...this.vm.roles()].filter(r => r.code !== 'SUPER_ADMIN').sort((a, b) => b.level - a.level),
  );

  private readonly draft = computed<RoleDraft>(() => ({
    label: this.label(),
    code: this.code(),
    description: this.description(),
    level: this.level(),
    permissions: this.permissions(),
  }));
  protected readonly errors = computed(() =>
    validateRoleDraft(this.draft(), this.vm.roles().map(r => r.code), this.maxLevel()),
  );
  protected readonly valid = computed(() => Object.keys(this.errors()).length === 0);

  protected canGrant(code: string): boolean {
    return this.superAdmin() || this.actorPermissions().includes(code);
  }

  protected onLabel(value: string): void {
    this.label.set(value);
    if (!this.codeTouched()) this.code.set(codeFromLabel(value));
  }

  protected onCode(value: string): void {
    this.codeTouched.set(true);
    this.code.set(value.toUpperCase().replace(/[^A-Z0-9_]/g, '_'));
  }

  protected onLevel(value: number | string): void {
    const n = Math.round(Number(value));
    this.level.set(Number.isFinite(n) ? Math.min(LEVEL_MAX, Math.max(LEVEL_MIN, n)) : LEVEL_MIN);
  }

  protected toggle(code: string): void {
    if (this.canGrant(code)) this.permissions.update(set => togglePermission(set, code));
  }

  protected toggleGroup(group: MatrixGroup): void {
    const codes = group.rows.map(r => r.code).filter(c => this.canGrant(c));
    this.permissions.update(set => toggleDomain(set, codes));
  }

  protected groupCount(group: MatrixGroup): number {
    return group.rows.filter(r => this.permissions().has(r.code)).length;
  }

  protected isOpen(group: MatrixGroup): boolean {
    return this.openGroups().has(group.domain.key);
  }

  protected toggleOpen(group: MatrixGroup): void {
    this.openGroups.update(set => togglePermission(set, group.domain.key));
  }

  /** Part des droits d'un rôle existant (seulement ceux que le compte peut donner). */
  protected startFrom(code: string): void {
    const role = this.vm.roles().find(r => r.code === code);
    if (!role) return;
    this.permissions.set(new Set(role.permissions.filter(p => this.canGrant(p))));
    this.openGroups.set(new Set(this.groups().filter(g => this.groupCount(g) > 0).map(g => g.domain.key)));
  }

  protected reset(): void {
    this.label.set('');
    this.code.set('');
    this.codeTouched.set(false);
    this.description.set('');
    this.level.set(20);
    this.permissions.set(new Set());
    this.openGroups.set(new Set());
    this.submitted.set(false);
  }

  protected async submit(): Promise<void> {
    this.submitted.set(true);
    if (!this.valid() || this.vm.saving()) return;
    const role = await this.vm.createRole(toCreateRequest(this.draft()));
    if (role) {
      this.reset();
      this.created.emit(role);
    }
  }
}
