import { permissionLabel } from '../../roles/models/permission-matrix';
import type { RoleRecord, UserRecord } from './users.model';

/**
 * Changement de rôle d'un compte (maquette Figma « modifier un role ») :
 * rôle actuel = le plus élevé du compte ; droits gagnés / perdus = écart
 * entre les permissions de l'ancien et du nouveau rôle.
 */
export interface RoleChange {
  gained: string[];
  lost: string[];
}

export const currentRoleOf = (user: Pick<UserRecord, 'roles'>, roles: readonly RoleRecord[]): RoleRecord | undefined => {
  const top = [...user.roles].sort((a, b) => b.level - a.level)[0];
  return top ? roles.find(r => r.code === top.code) : undefined;
};

const label = (code: string) => permissionLabel({ code, description: null });

export function roleChange(current: RoleRecord | undefined, next: RoleRecord | undefined): RoleChange {
  const before = new Set(current?.permissions ?? []);
  const after = new Set(next?.permissions ?? []);
  return {
    gained: [...after].filter(p => !before.has(p)).map(label),
    lost: [...before].filter(p => !after.has(p)).map(label),
  };
}
