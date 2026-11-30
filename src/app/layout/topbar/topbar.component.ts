import { Component, EventEmitter, inject, Output, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth/auth.service';
import { AuthFacade } from '../../features/auth/state/auth.facade';
import { NotificationService } from '../../core/services/notification.service';
import { AppLanguage, LanguageService } from '../../core/services/language.service';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-topbar',
  styleUrl: './topbar.component.scss',
  templateUrl: './topbar.component.html',
})
export class TopbarComponent {
  @Output() menuToggle = new EventEmitter<void>();

  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AuthService);
  protected readonly notifications = inject(NotificationService);
  protected readonly language = inject(LanguageService);
  protected readonly notificationOpen = signal(false);
  protected readonly profileMenuOpen = signal(false);
  private readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);
  protected searchText = '';

  protected get userInitial(): string {
    return this.auth.session()?.email.charAt(0).toUpperCase() ?? 'A';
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
