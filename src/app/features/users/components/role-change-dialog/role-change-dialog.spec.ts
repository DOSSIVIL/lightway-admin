import { TestBed } from '@angular/core/testing';
import { describe, expect, it, vi } from 'vitest';
import type { RoleRecord, UserRecord } from '../../models/users.model';
import { RoleChangeDialog } from './role-change-dialog';

const role = (code: string, level: number, permissions: string[]): RoleRecord => ({
  id: code, code, label: code, level, isSystem: true, description: null, permissions,
});
const user = {
  id: 'u1', name: 'Amina Mballa', email: 'amina@example.com',
  roles: [{ code: 'DRIVER', label: 'DRIVER', level: 10, expiresAt: null }],
} as UserRecord;
const roles = [role('DRIVER', 10, ['report:create']), role('AUTHORITY', 50, ['report:moderate'])];

const render = (saving = false) => {
  const fixture = TestBed.createComponent(RoleChangeDialog);
  fixture.componentRef.setInput('user', user);
  fixture.componentRef.setInput('roles', roles);
  fixture.componentRef.setInput('saving', saving);
  const closed = vi.fn();
  const confirmed = vi.fn();
  fixture.componentInstance.closed.subscribe(closed);
  fixture.componentInstance.confirmed.subscribe(confirmed);
  fixture.detectChanges();
  return { fixture, el: fixture.nativeElement as HTMLElement, closed, confirmed };
};
const escape = () => document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));

describe('RoleChangeDialog', () => {
  it('shows what the account gains and loses, then confirms', async () => {
    const { fixture, el, confirmed } = render();
    const select = el.querySelector('select')!;
    select.value = 'AUTHORITY';
    select.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    await fixture.whenStable();

    expect(el.querySelector('.gained')?.textContent).toContain('Pourra faire en plus');
    expect(el.querySelector('.lost')?.textContent).toContain('Ne pourra plus faire');
    [...el.querySelectorAll('button')].find(b => b.textContent?.includes('Confirmer'))!.click();
    expect(confirmed).toHaveBeenCalledWith({ from: roles[0], to: roles[1] });
  });

  it('closes with Escape, but not while saving', () => {
    const idle = render();
    escape();
    expect(idle.closed).toHaveBeenCalledOnce();
    idle.fixture.destroy();

    const busy = render(true);
    escape();
    expect(busy.closed).not.toHaveBeenCalled();
  });
});
