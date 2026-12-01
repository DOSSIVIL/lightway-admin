import type { AdminRole } from './role.model';

/** Le rôle Super Admin est verrouillé (le backend refuse aussi) : on ne peut pas se couper l'accès. */
export const LOCKED_ROLE_CODES: ReadonlySet<string> = new Set(['SUPER_ADMIN']);

export const isRoleEditable = (role: Pick<AdminRole, 'code'>): boolean =>
  !LOCKED_ROLE_CODES.has(role.code);

export interface PermissionDiff {
  added: string[];
  removed: string[];
}

/** Droits ajoutés / retirés entre l'état enregistré et les cases cochées. */
export function diffPermissions(before: readonly string[], after: ReadonlySet<string>): PermissionDiff {
  const initial = new Set(before);
  return {
    added: [...after].filter(code => !initial.has(code)).sort(),
    removed: [...initial].filter(code => !after.has(code)).sort(),
  };
}

/** Coche ou décoche une case ; renvoie un nouvel ensemble (signal immuable). */
export function togglePermission(draft: ReadonlySet<string>, code: string): Set<string> {
  const next = new Set(draft);
  if (next.has(code)) next.delete(code);
  else next.add(code);
  return next;
}

/** Coche tout un domaine, ou le décoche si tout y est déjà coché. */
export function toggleDomain(draft: ReadonlySet<string>, codes: readonly string[]): Set<string> {
  const next = new Set(draft);
  const allChecked = codes.every(code => next.has(code));
  for (const code of codes) {
    if (allChecked) next.delete(code);
    else next.add(code);
  }
  return next;
}
