import { describe, expect, it } from 'vitest';
import { decodeAccessToken } from './token-claims';

const b64url = (value: object) =>
  btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify(value))))
    .replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const token = (payload: object) => `${b64url({ alg: 'HS256' })}.${b64url(payload)}.signature`;

describe('decodeAccessToken', () => {
  it('reads identity, roles and permissions', () => {
    expect(decodeAccessToken(token({ sub: 'u1', email: 'amélie@ex.cm', roles: ['ADMIN'], permissions: ['user:read'] })))
      .toEqual({ sub: 'u1', email: 'amélie@ex.cm', roles: ['ADMIN'], permissions: ['user:read'] });
  });

  it('accepts older tokens without roles', () => {
    expect(decodeAccessToken(token({ sub: 'u1', email: 'a@b.c' }))?.roles).toEqual([]);
  });

  it('returns null for missing or malformed tokens', () => {
    expect(decodeAccessToken(null)).toBeNull();
    expect(decodeAccessToken('pas-un-jeton')).toBeNull();
    expect(decodeAccessToken('a.%%%.c')).toBeNull();
  });
});
