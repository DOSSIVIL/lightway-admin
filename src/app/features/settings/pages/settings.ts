import { DatePipe, registerLocaleData } from '@angular/common';
import localeFr from '@angular/common/locales/fr';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { getApiErrorMessage } from '../../../core/http/api-error';
import { ThemeService } from '../../../core/services/theme.service';
import { AuthFacade } from '../../auth/state/auth.facade';
import { ProfileApi } from '../data-access/profile.api';
import type { Profile } from '../models/profile.model';

registerLocaleData(localeFr);

@Component({
  imports: [DatePipe, FormsModule],
  selector: 'lw-settings',
  styleUrl: './settings.scss',
  templateUrl: './settings.html',
})
export class Settings implements OnInit {
  protected readonly profile = signal<Profile | null>(null);
  protected readonly loading = signal(true);
  protected readonly profileError = signal('');
  protected readonly passwordLoading = signal(false);
  protected readonly passwordError = signal('');
  protected readonly passwordSuccess = signal('');
  protected readonly theme = inject(ThemeService);
  protected readonly avatarFailed = signal(false);
  protected currentPassword = '';
  protected newPassword = '';
  protected confirmPassword = '';

  private readonly profileApi = inject(ProfileApi);
  private readonly authFacade = inject(AuthFacade);

  ngOnInit(): void {
    void this.loadProfile();
  }

  protected async loadProfile(): Promise<void> {
    this.loading.set(true);
    this.profileError.set('');
    try {
      this.profile.set(await this.profileApi.getCurrentProfile());
      this.avatarFailed.set(false);
    } catch (error) {
      this.profileError.set(
        getApiErrorMessage(error, 'Impossible de charger votre profil.'),
      );
    } finally {
      this.loading.set(false);
    }
  }

  protected setTheme(value: string): void {
    if (value === 'light') this.theme.setPreference('light');
    else if (value === 'dark') this.theme.setPreference('dark');
    else if (value === 'system') this.theme.setPreference('system');
  }

  protected initials(name: string): string {
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0))
      .join('')
      .toUpperCase();
  }

  protected onAvatarError(): void {
    this.avatarFailed.set(true);
  }

  protected async submitPassword(): Promise<void> {
    this.passwordError.set('');
    this.passwordSuccess.set('');

    if (this.newPassword !== this.confirmPassword) {
      this.passwordError.set('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    this.passwordLoading.set(true);
    try {
      await this.authFacade.changePassword(
        this.currentPassword,
        this.newPassword,
      );
      this.currentPassword = '';
      this.newPassword = '';
      this.confirmPassword = '';
      this.passwordSuccess.set('Votre mot de passe a été modifié avec succès.');
      const currentProfile = this.profile();
      if (currentProfile) {
        this.profile.set({ ...currentProfile, mustChangePassword: false });
      }
    } catch (error) {
      this.passwordError.set(
        getApiErrorMessage(error, 'La modification du mot de passe a échoué.'),
      );
    } finally {
      this.passwordLoading.set(false);
    }
  }
}
