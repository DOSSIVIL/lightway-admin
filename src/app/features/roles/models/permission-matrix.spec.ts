import { describe, expect, it } from 'vitest';
import type { AdminRole, PermissionRecord } from './role.model';
import { buildPermissionMatrix, permissionLabel } from './permission-matrix';

const role = (code: string, level: number, permissions: string[]): AdminRole => ({
  id: code, code, label: code, level, isSystem: true, description: null, permissions,
});
const perm = (code: string): PermissionRecord => {
  const [resource, action] = code.split(':');
  return { id: code, code, resource, action, description: `${action} ${resource}` };
};

describe('buildPermissionMatrix', () => {
  const roles = [role('DRIVER', 10, ['report:create']), role('ADMIN', 90, ['user:read', 'report:create'])];
  const permissions = [perm('report:create'), perm('user:read'), perm('weird:thing')];

  it('orders columns by level and groups rows by domain', () => {
    const m = buildPermissionMatrix(roles, permissions);
    expect(m.roles.map(r => r.code)).toEqual(['ADMIN', 'DRIVER']);
    expect(m.groups.map(g => g.domain.key)).toEqual(['accounts', 'reports', 'other']);
  });

  it('marks which role grants each permission', () => {
    const m = buildPermissionMatrix(roles, permissions);
    const report = m.groups.find(g => g.domain.key === 'reports')!.rows[0];
    expect(report.grants).toEqual([true, true]);
    const user = m.groups.find(g => g.domain.key === 'accounts')!.rows[0];
    expect(user.grants).toEqual([true, false]);
  });

  it('uses readable labels, falling back to the backend description', () => {
    expect(permissionLabel(perm('user:read'))).toBe('Consultation des comptes');
    expect(permissionLabel(perm('weird:thing'))).toBe('thing weird');
  });
});
