import { DOCUMENT } from '@angular/common';
import { inject, Injectable, signal } from '@angular/core';

export type AppLanguage = 'fr' | 'en';

const LANGUAGE_KEY = 'lightway-admin-language';

@Injectable({ providedIn: 'root' })
export class LanguageService {
  private readonly document = inject(DOCUMENT);
  readonly language = signal<AppLanguage>(
    localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'fr',
  );

  constructor() {
    this.document.documentElement.lang = this.language();
  }

  setLanguage(language: AppLanguage): void {
    this.language.set(language);
    localStorage.setItem(LANGUAGE_KEY, language);
    this.document.documentElement.lang = language;
  }
}
