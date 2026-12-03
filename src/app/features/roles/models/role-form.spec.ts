import { describe, expect, it } from 'vitest';
import { codeFromLabel, levelTier, toCreateRequest, validateRoleDraft, type RoleDraft } from './role-form';
import { assignableRoles, isProtectedAccount, maxCreatableLevel } from './role-assign';

const draft = (over: Partial<RoleDraft> = {}): RoleDraft => ({
  label: 'Agent de voirie', code: 'AGENT_DE_VOIRIE', description: '', level: 20,
  permissions: new Set(['report:read']), ...over,
});

describe('role-form', () => {
  it('builds a backend code from the label', () => {
    expect(codeFromLabel('Agent de voirie')).toBe('AGENT_DE_VOIRIE');
    expect(codeFromLabel('  Équipe d’intervention 2 ')).toBe('EQUIPE_D_INTERVENTION_2');
    expect(codeFromLabel('123 Mairie')).toBe('MAIRIE');
    expect(codeFromLabel('a'.repeat(80))).toHaveLength(50);
  });

  it('accepts a valid draft', () => {
    expect(validateRoleDraft(draft(), ['DRIVER'])).toEqual({});
  });

  it('reports every invalid field', () => {
    const errors = validateRoleDraft(
      draft({ label: 'x', code: 'driver', level: 5, permissions: new Set() }), [],
    );
    expect(Object.keys(errors).sort()).toEqual(['code', 'label', 'level', 'permissions']);
    expect(validateRoleDraft(draft({ code: 'DRIVER' }), ['DRIVER']).code).toContain('déjà');
    expect(validateRoleDraft(draft({ level: 101 }), []).level).toBeDefined();
  });

  it('caps the weight to what the account may create', () => {
    expect(validateRoleDraft(draft({ level: 85 }), [], 79).level).toContain('79');
    expect(maxCreatableLevel(['ADMIN'])).toBe(79);
    expect(maxCreatableLevel(['SUPER_ADMIN'])).toBe(100);
  });

  it('describes the weight', () => {
    expect([10, 30, 50, 80, 100].map(l => levelTier(l).tone)).toEqual(['low', 'mid', 'high', 'admin', 'admin']);
  });

  it('sends trimmed values and sorted permissions', () => {
    expect(toCreateRequest(draft({ label: ' Agent ', permissions: new Set(['map:read', 'report:read']) })))
      .toMatchObject({ label: 'Agent', permissionCodes: ['map:read', 'report:read'] });
  });
});

describe('role-assign', () => {
  const role = (code: string, level: number) =>
    ({ id: code, code, label: code, level, isSystem: true, description: null, permissions: [] });
  const roles = [role('SUPER_ADMIN', 100), role('ADMIN', 80), role('DRIVER', 10), role('AUTHORITY', 60)];

  it('locks administrator accounts', () => {
    const user = (code: string) => ({ roles: [{ code, label: code, level: 0, expiresAt: null }] });
    expect(isProtectedAccount(user('ADMIN'))).toBe(true);
    expect(isProtectedAccount(user('SUPER_ADMIN'))).toBe(true);
    expect(isProtectedAccount(user('DRIVER'))).toBe(false);
  });

  it('never offers Super administrateur, and admin-level roles only to a super admin', () => {
    expect(assignableRoles(roles, ['ADMIN']).map(r => r.code)).toEqual(['AUTHORITY', 'DRIVER']);
    expect(assignableRoles(roles, ['SUPER_ADMIN']).map(r => r.code)).toEqual(['ADMIN', 'AUTHORITY', 'DRIVER']);
  });
});
