import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthService } from '../../../../core/auth/auth.service';
import type { AdminRole, PermissionRecord } from '../../models/role.model';
import { RolesFacade } from '../../state/roles.facade';
import { RolesList } from './roles-list';

const b64url = (value: object) =>
  btoa(JSON.stringify(value)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const tokenWith = (permissions: string[]) =>
  `${b64url({ alg: 'HS256' })}.${b64url({ sub: 'me', email: 'me@ex.cm', roles: [], permissions })}.sig`;

const perm = (code: string): PermissionRecord => {
  const [resource, action] = code.split(':');
  return { id: `p-${code}`, code, resource, action, description: null };
};
const role = (code: string, level: number, permissions: string[]): AdminRole => ({
  id: `r-${code}`, code, label: code, level, isSystem: true, description: null, permissions,
});

describe('RolesList permission editing', () => {
  let facade: {
    roles: ReturnType<typeof signal<AdminRole[]>>;
    permissions: ReturnType<typeof signal<PermissionRecord[]>>;
    loading: ReturnType<typeof signal<boolean>>;
    error: ReturnType<typeof signal<string>>;
    saving: ReturnType<typeof signal<boolean>>;
    load: ReturnType<typeof vi.fn>;
    savePermissions: ReturnType<typeof vi.fn>;
  };

  const render = (permissions: string[]) => {
    TestBed.configureTestingModule({
      imports: [RolesList],
      providers: [
        { provide: RolesFacade, useValue: facade },
        { provide: AuthService, useValue: { accessToken: tokenWith(permissions), session: signal(null) } },
      ],
    });
    const fixture = TestBed.createComponent(RolesList);
    fixture.detectChanges();
    return fixture;
  };
  const buttons = (el: HTMLElement, text: string) =>
    [...el.querySelectorAll('button')].filter(
      b => b.textContent?.includes(text) || b.getAttribute('aria-label')?.includes(text),
    );

  beforeEach(() => {
    facade = {
      roles: signal([
        role('SUPER_ADMIN', 100, ['report:read', 'map:read']),
        role('DRIVER', 10, ['report:read']),
      ]),
      permissions: signal([perm('report:read'), perm('map:read')]),
      loading: signal(false),
      error: signal(''),
      saving: signal(false),
      load: vi.fn(),
      savePermissions: vi.fn().mockResolvedValue(true),
    };
  });

  it('is read-only without permission:assign', () => {
    const el: HTMLElement = render(['role:read']).nativeElement;
    expect(buttons(el, 'Modifier')).toHaveLength(0);
    expect(el.textContent).toContain('Lecture seule');
  });

  it('locks SUPER_ADMIN and lets other roles be edited', () => {
    const el: HTMLElement = render(['permission:assign']).nativeElement;
    const edit = buttons(el, 'Modifier');
    expect(edit).toHaveLength(1);
    expect(edit[0].getAttribute('aria-label')).toContain('DRIVER');
    expect(el.querySelector('.lock')).not.toBeNull();
  });

  it('checks a box and saves exactly the checked permissions', async () => {
    const fixture = render(['permission:assign']);
    const el: HTMLElement = fixture.nativeElement;
    buttons(el, 'Modifier')[0].click();
    fixture.detectChanges();

    const boxes = [...el.querySelectorAll<HTMLInputElement>('input.perm-check')];
    expect(boxes.map(b => b.checked)).toEqual([true, false]);
    const save = buttons(el, 'Enregistrer')[0];
    expect(save.disabled).toBe(true);

    boxes[1].click();
    fixture.detectChanges();
    expect(el.querySelector('.edit-bar')?.textContent).toContain('+1 ajouté');
    expect(save.disabled).toBe(false);

    save.click();
    await fixture.whenStable();
    expect(facade.savePermissions).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'DRIVER' }),
      ['map:read', 'report:read'],
    );
  });

  it('refuses to save an empty role and cancels with Escape', () => {
    const fixture = render(['permission:assign']);
    const el: HTMLElement = fixture.nativeElement;
    buttons(el, 'Modifier')[0].click();
    fixture.detectChanges();

    el.querySelector<HTMLInputElement>('input.perm-check')!.click();
    fixture.detectChanges();
    expect(el.textContent).toContain('Un rôle doit garder au moins un droit.');
    expect(buttons(el, 'Enregistrer')[0].disabled).toBe(true);

    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    fixture.detectChanges();
    expect(el.querySelector('input.perm-check')).toBeNull();
    expect(facade.savePermissions).not.toHaveBeenCalled();
  });
});
