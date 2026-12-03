/**
 * Formulaire « Créer un rôle » (onglet 1 de la page Rôles et permissions) :
 * nom, code technique, description, poids (10 à 100) et permissions.
 * Les règles suivent le backend (CreateRoleDto) pour afficher les erreurs
 * avant l'envoi ; le backend revérifie tout.
 */

export const LEVEL_MIN = 10;
export const LEVEL_MAX = 100;
/** À partir de ce poids, le rôle est du niveau administration (réservé au super administrateur). */
export const ADMIN_LEVEL = 80;

export interface RoleDraft {
  label: string;
  code: string;
  description: string;
  level: number;
  permissions: ReadonlySet<string>;
}

export type RoleDraftErrors = Partial<Record<'label' | 'code' | 'description' | 'level' | 'permissions', string>>;

export interface CreateRoleRequest {
  code: string;
  label: string;
  description: string;
  level: number;
  permissionCodes: string[];
}

const CODE_PATTERN = /^[A-Z][A-Z0-9_]{1,49}$/;

/** « Agent de voirie » → « AGENT_DE_VOIRIE » (sans accents, 50 caractères au plus). */
export function codeFromLabel(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^[^A-Z]+/, '')
    .replace(/_+$/, '')
    .slice(0, 50)
    .replace(/_+$/, '');
}

export interface LevelTier {
  label: string;
  tone: 'low' | 'mid' | 'high' | 'admin';
}

/** Repère lisible du poids, aligné sur les rôles système (100, 80, 60, 50, 30, 10). */
export function levelTier(level: number): LevelTier {
  if (level >= ADMIN_LEVEL) return { label: 'Administration', tone: 'admin' };
  if (level >= 50) return { label: 'Élevé', tone: 'high' };
  if (level >= 30) return { label: 'Intermédiaire', tone: 'mid' };
  return { label: 'Bas', tone: 'low' };
}

export function validateRoleDraft(
  draft: RoleDraft,
  existingCodes: readonly string[],
  maxLevel = LEVEL_MAX,
): RoleDraftErrors {
  const errors: RoleDraftErrors = {};
  const label = draft.label.trim();
  if (label.length < 2) errors.label = 'Donnez un nom d’au moins 2 caractères.';
  else if (label.length > 100) errors.label = 'Le nom ne doit pas dépasser 100 caractères.';

  if (!CODE_PATTERN.test(draft.code)) {
    errors.code = 'Majuscules, chiffres et _ uniquement, en commençant par une lettre (2 à 50 caractères).';
  } else if (existingCodes.includes(draft.code)) {
    errors.code = 'Un rôle porte déjà ce code.';
  }

  if (draft.description.length > 1000) errors.description = 'La description ne doit pas dépasser 1000 caractères.';

  if (!Number.isInteger(draft.level) || draft.level < LEVEL_MIN || draft.level > LEVEL_MAX) {
    errors.level = `Choisissez un poids entier entre ${LEVEL_MIN} et ${LEVEL_MAX}.`;
  } else if (draft.level > maxLevel) {
    errors.level = `Votre compte peut créer des rôles jusqu’au poids ${maxLevel}.`;
  }

  if (draft.permissions.size === 0) errors.permissions = 'Cochez au moins une permission.';
  return errors;
}

export function toCreateRequest(draft: RoleDraft): CreateRoleRequest {
  return {
    code: draft.code,
    label: draft.label.trim(),
    description: draft.description.trim(),
    level: draft.level,
    permissionCodes: [...draft.permissions].sort(),
  };
}
