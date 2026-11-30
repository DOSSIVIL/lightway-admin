import { Injectable, signal } from '@angular/core';
import type { AuthSession } from '../../features/auth/models/auth.model';

const SESSION_KEY = 'lightway-admin-session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly session = signal<AuthSession | null>(this.restoreSession());

  get accessToken(): string | null {
    return this.session()?.accessToken ?? null;
  }

  saveSession(session: AuthSession): void {
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(session));
    this.session.set(session);
  }

  clearSession(): void {
    sessionStorage.removeItem(SESSION_KEY);
    this.session.set(null);
  }

  private restoreSession(): AuthSession | null {
    const stored = sessionStorage.getItem(SESSION_KEY);
    if (!stored) {
      return null;
    }

    try {
      const session = JSON.parse(stored) as AuthSession;
      if (
        typeof session.accessToken === 'string' &&
        typeof session.email === 'string' &&
        typeof session.mustChangePassword === 'boolean'
      ) {
        return session;
      }
    } catch {
      sessionStorage.removeItem(SESSION_KEY);
    }

    return null;
  }
}
