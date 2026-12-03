import type { RoleRecord, UserRecord } from '../../users/models/users.model';
import { ADMIN_LEVEL } from './role-form';

/**
 * Onglet « Attribuer un rôle » : les comptes administrateurs (ADMIN,
 * SUPER_ADMIN) sont affichés mais verrouillés — le backend refuse aussi
 * de modifier leurs rôles.
 */
export const PROTECTED_ROLE_CODES: readonly string[] = ['SUPER_ADMIN', 'ADMIN'];

export const isProtectedAccount = (user: Pick<UserRecord, 'roles'>): boolean =>
  user.roles.some(role => PROTECTED_ROLE_CODES.includes(role.code));

/**
 * Rôles proposés : jamais Super administrateur ; les rôles de niveau
 * administration (poids ≥ 80) seulement pour un super administrateur.
 */
export function assignableRoles(roles: readonly RoleRecord[], actorRoles: readonly string[]): RoleRecord[] {
  const superAdmin = actorRoles.includes('SUPER_ADMIN');
  return roles
    .filter(role => role.code !== 'SUPER_ADMIN' && (superAdmin || role.level < ADMIN_LEVEL))
    .sort((a, b) => b.level - a.level);
}

/** Poids maximal d'un rôle que ce compte peut créer (cf. backend RolesService.createRole). */
export const maxCreatableLevel = (actorRoles: readonly string[]): number =>
  actorRoles.includes('SUPER_ADMIN') ? 100 : ADMIN_LEVEL - 1;
