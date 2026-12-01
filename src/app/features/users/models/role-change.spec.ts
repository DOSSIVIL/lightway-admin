import { describe, expect, it } from 'vitest';
import type { RoleRecord } from './users.model';
import { currentRoleOf, roleChange } from './role-change';

const role = (code: string, level: number, permissions: string[]): RoleRecord => ({
  id: code, code, label: code, level, isSystem: true, description: null, permissions,
});
const driver = role('DRIVER', 10, ['report:create', 'danger_point:read']);
const authority = role('AUTHORITY', 50, ['danger_point:read', 'report:moderate']);

describe('roleChange', () => {
  it('lists gained and lost rights with readable labels', () => {
    expect(roleChange(driver, authority)).toEqual({
      gained: ['Modération des signalements'],
      lost: ['Émission d’un signalement d’incident'],
    });
  });

  it('handles a user without role', () => {
    expect(roleChange(undefined, driver).gained).toHaveLength(2);
    expect(roleChange(driver, driver)).toEqual({ gained: [], lost: [] });
  });

  it('current role is the highest-level role of the account', () => {
    const user = { roles: [{ code: 'DRIVER', label: '', level: 10, expiresAt: null }, { code: 'AUTHORITY', label: '', level: 50, expiresAt: null }] };
    expect(currentRoleOf(user, [driver, authority])?.code).toBe('AUTHORITY');
    expect(currentRoleOf({ roles: [] }, [driver])).toBeUndefined();
  });
});
