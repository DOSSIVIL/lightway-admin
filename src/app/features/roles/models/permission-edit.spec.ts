import { describe, expect, it } from 'vitest';
import { diffPermissions, isRoleEditable, toggleDomain, togglePermission } from './permission-edit';

describe('permission editing', () => {
  it('locks only SUPER_ADMIN', () => {
    expect(isRoleEditable({ code: 'SUPER_ADMIN' })).toBe(false);
    expect(isRoleEditable({ code: 'ADMIN' })).toBe(true);
    expect(isRoleEditable({ code: 'CUSTOM_ROLE' })).toBe(true);
  });

  it('diffs saved and checked permissions', () => {
    expect(diffPermissions(['a:read', 'b:read'], new Set(['b:read', 'c:read']))).toEqual({
      added: ['c:read'],
      removed: ['a:read'],
    });
    expect(diffPermissions(['a:read'], new Set(['a:read']))).toEqual({ added: [], removed: [] });
  });

  it('toggles one box without mutating the draft', () => {
    const draft = new Set(['a:read']);
    expect([...togglePermission(draft, 'b:read')].sort()).toEqual(['a:read', 'b:read']);
    expect([...togglePermission(draft, 'a:read')]).toEqual([]);
    expect([...draft]).toEqual(['a:read']);
  });

  it('checks a whole domain, or clears it when already full', () => {
    expect([...toggleDomain(new Set(['x:read', 'a:read']), ['a:read', 'a:write'])].sort())
      .toEqual(['a:read', 'a:write', 'x:read']);
    expect([...toggleDomain(new Set(['a:read', 'a:write']), ['a:read', 'a:write'])]).toEqual([]);
  });
});
