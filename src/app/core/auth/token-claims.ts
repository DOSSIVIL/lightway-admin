/**
 * Contenu du jeton d'accès (JWT) émis par le backend : identité, rôles et
 * permissions de l'utilisateur. Lecture seule, côté interface : le backend
 * revérifie les droits à chaque requête.
 */
export interface TokenClaims {
  sub: string;
  email: string;
  roles: string[];
  permissions: string[];
}

const base64UrlDecode = (part: string): string => {
  const base64 = part.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(part.length / 4) * 4, '=');
  const binary = atob(base64);
  const bytes = Uint8Array.from(binary, c => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
};

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? value.filter((v): v is string => typeof v === 'string') : [];

export function decodeAccessToken(token: string | null | undefined): TokenClaims | null {
  const payload = token?.split('.')[1];
  if (!payload) return null;
  try {
    const claims = JSON.parse(base64UrlDecode(payload)) as Record<string, unknown>;
    if (typeof claims['sub'] !== 'string') return null;
    return {
      sub: claims['sub'],
      email: typeof claims['email'] === 'string' ? claims['email'] : '',
      roles: strings(claims['roles']),
      permissions: strings(claims['permissions']),
    };
  } catch {
    return null;
  }
}
