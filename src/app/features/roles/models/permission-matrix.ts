import type { AdminRole, PermissionRecord } from './role.model';

/**
 * Matrice « permissions × rôles » de la page Rôles et permissions (maquette
 * Figma « roles et permissions ») : permissions regroupées par domaine,
 * une colonne par rôle, une coche si le rôle accorde la permission.
 */

export interface PermissionDomain {
  key: string;
  label: string;
  icon: string;
  resources: readonly string[];
}

export interface MatrixRow {
  code: string;
  label: string;
  /** Une valeur par colonne (même ordre que `MatrixView.roles`). */
  grants: boolean[];
}

export interface MatrixGroup {
  domain: PermissionDomain;
  rows: MatrixRow[];
}

export interface MatrixView {
  roles: AdminRole[];
  groups: MatrixGroup[];
}

export const PERMISSION_DOMAINS: readonly PermissionDomain[] = [
  { key: 'accounts', label: 'Domaine comptes', icon: 'group', resources: ['user'] },
  { key: 'roles', label: 'Domaine rôles et permissions', icon: 'admin_panel_settings', resources: ['role', 'permission'] },
  { key: 'auth', label: 'Domaine authentification', icon: 'lock', resources: ['auth', 'session'] },
  { key: 'reports', label: 'Domaine signalements', icon: 'report', resources: ['report'] },
  { key: 'road', label: 'Domaine points routiers', icon: 'location_on', resources: ['danger_point', 'map'] },
  { key: 'partners', label: 'Domaine partenaires', icon: 'handshake', resources: ['partner', 'api'] },
  { key: 'audit', label: 'Domaine journal', icon: 'receipt_long', resources: ['audit'] },
  { key: 'stats', label: 'Domaine statistiques', icon: 'bar_chart', resources: ['stats'] },
];

const OTHER_DOMAIN: PermissionDomain = { key: 'other', label: 'Autres', icon: 'more_horiz', resources: [] };

/** Libellés lisibles des permissions connues du backend. */
export const PERMISSION_LABELS: Readonly<Record<string, string>> = {
  'user:create': 'Création des accès internes',
  'user:read': 'Consultation des comptes',
  'user:update': 'Modification des comptes',
  'user:delete': 'Suppression des comptes',
  'user:assign_role': 'Modification des rôles utilisateurs',
  'role:create': 'Création de rôles',
  'role:read': 'Consultation des rôles',
  'role:update': 'Modification des rôles',
  'role:delete': 'Suppression de rôles',
  'permission:read': 'Consultation des permissions',
  'permission:assign': 'Attribution des permissions aux rôles',
  'auth:login': 'Connexion',
  'auth:logout': 'Déconnexion',
  'auth:refresh': 'Renouvellement de session',
  'auth:mfa': 'Double authentification',
  'session:revoke': 'Révocation des sessions',
  'report:create': 'Émission d’un signalement d’incident',
  'report:read': 'Consultation des signalements',
  'report:confirm': 'Confirmation d’un signalement',
  'report:invalidate': 'Invalidation d’un signalement',
  'report:moderate': 'Modération des signalements',
  'danger_point:create': 'Ajout de points d’intérêt ou dangers',
  'danger_point:read': 'Consultation des points routiers et zones à risque',
  'danger_point:update': 'Édition des points d’intérêt ou dangers',
  'danger_point:delete': 'Suppression des points d’intérêt ou dangers',
  'danger_point:validate': 'Validation officielle des points signalés',
  'map:read': 'Consultation de la carte',
  'map:update': 'Mise à jour de la carte',
  'partner:read': 'Consultation des partenaires',
  'partner:update': 'Gestion des partenaires',
  'api:consume': 'Accès à l’API partenaires',
  'audit:read': 'Consultation du journal d’audit et d’activité',
  'stats:read': 'Consultation des statistiques',
  'stats:export': 'Export des statistiques',
};

export const permissionLabel = (permission: Pick<PermissionRecord, 'code' | 'description'>): string =>
  PERMISSION_LABELS[permission.code] ?? permission.description ?? permission.code;

const resourceOf = (code: string) => code.split(':')[0] ?? code;

export function buildPermissionMatrix(
  roles: readonly AdminRole[],
  permissions: readonly PermissionRecord[],
): MatrixView {
  // Rôles les plus élevés à gauche, puis par libellé.
  const columns = [...roles].sort((a, b) => b.level - a.level || a.label.localeCompare(b.label));
  const grantsByRole = columns.map(role => new Set(role.permissions));

  const groups: MatrixGroup[] = [];
  for (const domain of [...PERMISSION_DOMAINS, OTHER_DOMAIN]) {
    const rows = permissions
      .filter(p => {
        const resource = p.resource || resourceOf(p.code);
        return domain === OTHER_DOMAIN
          ? !PERMISSION_DOMAINS.some(d => d.resources.includes(resource))
          : domain.resources.includes(resource);
      })
      .map(p => ({ code: p.code, label: permissionLabel(p), grants: grantsByRole.map(g => g.has(p.code)) }));
    if (rows.length) groups.push({ domain, rows });
  }
  return { roles: columns, groups };
}
