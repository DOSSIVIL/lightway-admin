import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

const THEME_KEY = 'lightway-admin-theme';
type Theme = 'light' | 'dark';
export type ThemePreference = Theme | 'system';

@Injectable({ providedIn: 'root' })
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly mediaQuery = this.document.defaultView?.matchMedia(
    '(prefers-color-scheme: dark)',
  );
  readonly preference = signal<ThemePreference>(this.readPreference());
  readonly theme = signal<Theme>(this.resolveTheme(this.preference()));

  constructor() {
    this.applyTheme(this.theme());
    this.mediaQuery?.addEventListener('change', this.onSystemThemeChange);
  }

  toggle(): void {
    const theme = this.theme() === 'light' ? 'dark' : 'light';
    this.setPreference(theme);
  }

  setPreference(preference: ThemePreference): void {
    this.preference.set(preference);
    localStorage.setItem(THEME_KEY, preference);
    this.applyTheme(this.resolveTheme(preference));
  }

  private readonly onSystemThemeChange = (): void => {
    if (this.preference() === 'system') {
      this.applyTheme(this.resolveTheme('system'));
    }
  };

  private readPreference(): ThemePreference {
    const stored = localStorage.getItem(THEME_KEY);
    return stored === 'light' || stored === 'dark' || stored === 'system'
      ? stored
      : 'light';
  }

  private resolveTheme(preference: ThemePreference): Theme {
    if (preference === 'system') {
      return this.mediaQuery?.matches ? 'dark' : 'light';
    }
    return preference;
  }

  private applyTheme(theme: Theme): void {
    this.theme.set(theme);
    this.document.documentElement.dataset['theme'] = theme;
    this.document.documentElement.style.colorScheme = theme;
  }
}
