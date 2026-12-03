import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { of } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/auth/auth.service';
import { UsersApi } from '../../../users/data-access/users.api';
import type { UserRecord } from '../../../users/models/users.model';
import type { AdminRole, PermissionRecord } from '../../models/role.model';
import { RolesFacade } from '../../state/roles.facade';
import { RolesList } from './roles-list';

/** Les trois onglets de la page Rôles et permissions (créer, vue d'ensemble, attribuer). */
const b64url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = (roles: string[], permissions: string[]) =>
  `${b64url({ alg: 'HS256' })}.${b64url({ sub: 'me', email: 'me@ex.cm', roles, permissions })}.sig`;

const perm = (code: string): PermissionRecord => {
  const [resource, action] = code.split(':');
  return { id: `p-${code}`, code, resource, action, description: null };
};
const role = (code: string, level: number, permissions: string[]): AdminRole => ({
  id: `r-${code}`, code, label: code, level, isSystem: true, description: null, permissions,
});
const user = (id: string, roleCode: string, level: number): UserRecord => ({
  id, name: `User ${id}`, email: `${id}@ex.cm`, status: 'ACTIVE',
  roles: [{ code: roleCode, label: roleCode, level, expiresAt: null }],
  mustChangePassword: false, firstLoginAt: null, lastLoginAt: null, loginCount: 0, createdAt: '', updatedAt: '',
});

const ALL = ['role:read', 'role:create', 'permission:assign', 'user:read', 'user:assign_role', 'report:read', 'map:read'];

describe('RolesList sections', () => {
  let facade: Record<string, unknown> & { createRole: ReturnType<typeof vi.fn> };
  let usersApi: { list: ReturnType<typeof vi.fn>; assignRole: ReturnType<typeof vi.fn>; revokeRole: ReturnType<typeof vi.fn> };

  const render = (roles: string[], permissions: string[]) => {
    TestBed.configureTestingModule({
      imports: [RolesList],
      providers: [
        { provide: RolesFacade, useValue: facade },
        { provide: UsersApi, useValue: usersApi },
        { provide: AuthService, useValue: { accessToken: token(roles, permissions), session: signal(null) } },
      ],
    });
    const fixture = TestBed.createComponent(RolesList);
    fixture.detectChanges();
    return fixture;
  };
  const tab = (el: HTMLElement, key: string) => el.querySelector<HTMLButtonElement>(`#tab-${key}`);

  beforeEach(() => {
    facade = {
      roles: signal([
        role('SUPER_ADMIN', 100, ['report:read', 'map:read']),
        role('ADMIN', 80, ['report:read']),
        role('DRIVER', 10, ['report:read']),
      ]),
      permissions: signal([perm('report:read'), perm('map:read')]),
      loading: signal(false),
      error: signal(''),
      saving: signal(false),
      load: vi.fn(),
      savePermissions: vi.fn(),
      createRole: vi.fn().mockResolvedValue(role('AGENT', 20, ['map:read'])),
    };
    usersApi = {
      list: vi.fn().mockReturnValue(of({
        data: [user('a', 'ADMIN', 80), user('d', 'DRIVER', 10)],
        meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
      })),
      assignRole: vi.fn(),
      revokeRole: vi.fn(),
    };
  });

  it('shows only the sections the account may use', () => {
    expect(render([], ['role:read']).nativeElement.querySelector('[role="tablist"]')).toBeNull();
    TestBed.resetTestingModule();
    const el: HTMLElement = render(['SUPER_ADMIN'], ALL).nativeElement;
    expect([...el.querySelectorAll('[role="tab"]')].map(t => t.id)).toEqual(['tab-create', 'tab-overview', 'tab-assign']);
    expect(tab(el, 'overview')?.getAttribute('aria-selected')).toBe('true');
  });

  it('creates a role with its weight and permissions, then shows the overview', async () => {
    const fixture = render(['SUPER_ADMIN'], ALL);
    const el: HTMLElement = fixture.nativeElement;
    tab(el, 'create')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const label = el.querySelector<HTMLInputElement>('input[name="label"]')!;
    label.value = 'Agent de voirie';
    label.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    await fixture.whenStable();
    // Le code suit le nom (vérifié dans la requête envoyée plus bas).
    expect(el.querySelector('.summary')?.textContent).toContain('Agent de voirie');

    el.querySelectorAll<HTMLButtonElement>('.group-toggle').forEach(b => b.click());
    fixture.detectChanges();
    el.querySelector<HTMLInputElement>('input[name="perm-map:read"]')!.click();
    fixture.detectChanges();

    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(facade.createRole).toHaveBeenCalledWith({
      code: 'AGENT_DE_VOIRIE', label: 'Agent de voirie', description: '', level: 20, permissionCodes: ['map:read'],
    });
    expect(tab(el, 'overview')?.getAttribute('aria-selected')).toBe('true');
  });

  it('refuses to submit a role without permission', async () => {
    const fixture = render(['SUPER_ADMIN'], ALL);
    const el: HTMLElement = fixture.nativeElement;
    tab(el, 'create')!.click();
    fixture.detectChanges();
    el.querySelector<HTMLFormElement>('form')!.dispatchEvent(new Event('submit'));
    await fixture.whenStable();
    fixture.detectChanges();
    expect(el.textContent).toContain('Cochez au moins une permission.');
    expect(facade.createRole).not.toHaveBeenCalled();
  });

  it('locks administrators and opens the role dialog for others', async () => {
    const fixture = render(['SUPER_ADMIN'], ALL);
    const el: HTMLElement = fixture.nativeElement;
    tab(el, 'assign')!.click();
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();

    const rows = [...el.querySelectorAll('.account')];
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain('Administrateur : rôle non modifiable');
    expect(rows[0].querySelector('button')).toBeNull();

    rows[1].querySelector<HTMLButtonElement>('button.change')!.click();
    fixture.detectChanges();
    const options = [...el.querySelectorAll('lw-role-change-dialog option')].map(o => o.textContent?.trim());
    expect(options).not.toContain('SUPER_ADMIN');
    expect(options).toContain('ADMIN');
  });
});
