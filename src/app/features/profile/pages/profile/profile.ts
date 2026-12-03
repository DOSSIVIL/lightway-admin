import { DatePipe } from '@angular/common';
import { Component, computed, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../../core/auth/auth.service';
import { decodeAccessToken } from '../../../../core/auth/token-claims';
import { buildPermissionMatrix, permissionLabel } from '../../../roles/models/permission-matrix';
import { UsersApi } from '../../../users/data-access/users.api';
import { SYSTEM_ROLE_OPTIONS, type UserRecord } from '../../../users/models/users.model';

/**
 * Page « Mon profil » (maquette Figma « profil admin ») : identité, rôle(s),
 * dernière connexion, permissions du compte (lues dans le jeton d'accès).
 */
@Component({
  imports: [DatePipe, RouterLink],
  selector: 'lw-profile',
  styleUrl: './profile.scss',
  templateUrl: './profile.html',
})
export class Profile implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly usersApi = inject(UsersApi);

  protected readonly claims = computed(() => decodeAccessToken(this.auth.accessToken));
  protected readonly user = signal<UserRecord | null>(null);

  protected readonly name = computed(() => this.user()?.name || this.claims()?.email || this.auth.session()?.email || '');
  protected readonly email = computed(() => this.user()?.email ?? this.claims()?.email ?? this.auth.session()?.email ?? '');
  protected readonly initials = computed(() =>
    this.name().split(/[\s@.]+/).filter(Boolean).slice(0, 2).map(p => p[0]?.toUpperCase()).join(''),
  );
  protected readonly roleLabels = computed(() =>
    (this.claims()?.roles ?? []).map(code => SYSTEM_ROLE_OPTIONS.find(r => r.code === code)?.label ?? code),
  );
  /** Permissions du compte, regroupées par domaine comme la page Rôles. */
  protected readonly permissionGroups = computed(() => {
    const codes = this.claims()?.permissions ?? [];
    const records = codes.map(code => {
      const [resource = code, action = ''] = code.split(':');
      return { id: code, code, resource, action, description: null };
    });
    return buildPermissionMatrix([], records).groups.map(g => ({
      label: g.domain.label,
      icon: g.domain.icon,
      permissions: g.rows.map(r => permissionLabel({ code: r.code, description: null })),
    }));
  });

  async ngOnInit(): Promise<void> {
    const id = this.claims()?.sub;
    if (!id) return;
    try {
      this.user.set(await firstValueFrom(this.usersApi.getById(id)));
    } catch {
      // Sans le droit user:read, le profil s'affiche avec les données du jeton.
    }
  }
}
