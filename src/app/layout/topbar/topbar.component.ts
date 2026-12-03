import { Component, EventEmitter, inject, OnInit, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthFacade } from '../../features/auth/state/auth.facade';
import { NotificationService } from '../../core/services/notification.service';
import { AppLanguage, LanguageService } from '../../core/services/language.service';
import { ThemeService } from '../../core/services/theme.service';
import { ProfileApi } from '../../features/settings/data-access/profile.api';
import type { Profile } from '../../features/settings/models/profile.model';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-topbar',
  styleUrl: './topbar.component.scss',
  templateUrl: './topbar.component.html',
})
export class TopbarComponent implements OnInit {
  @Output() menuToggle = new EventEmitter<void>();

  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  protected readonly language = inject(LanguageService);
  protected readonly notificationOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  protected readonly profile = signal<Profile | null>(null);
  protected readonly avatarFailed = signal(false);
  private readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  private readonly profileApi = inject(ProfileApi);
  protected searchText = '';

  ngOnInit(): void {
    void this.loadProfile();
  }

  protected get userInitial(): string {
    return this.auth.session()?.email.charAt(0).toUpperCase() ?? 'A';
  }

  protected onAvatarError(): void {
    this.avatarFailed.set(true);
  }

  private async loadProfile(): Promise<void> {
    try {
      this.profile.set(await this.profileApi.getCurrentProfile());
      this.avatarFailed.set(false);
    } catch {
      // The initials remain visible when the optional profile image is unavailable.
    }
  }

  protected searchUsers(): void {
    const search = this.searchText.trim();
    void this.router.navigate(['/users'], {
      queryParams: search ? { search } : {},
    });
  }

  protected setLanguage(language: AppLanguage): void {
    this.language.setLanguage(language);
    this.profileMenuOpen.set(false);
  }

  protected toggleProfileMenu(): void {
    this.profileMenuOpen.update((open) => !open);
    this.notificationOpen.set(false);
  }

  protected toggleNotifications(): void {
    this.notificationOpen.update((open) => !open);
    this.profileMenuOpen.set(false);
  }

  protected logout(): void {
    this.profileMenuOpen.set(false);
    this.authFacade.logout();
    void this.router.navigateByUrl('/login');
  }
}
