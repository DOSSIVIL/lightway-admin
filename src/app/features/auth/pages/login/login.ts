import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { getApiErrorMessage } from '../../../../core/http/api-error';
import { ThemeService } from '../../../../core/services/theme.service';
import { AuthFacade } from '../../state/auth.facade';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login {
  protected readonly theme = inject(ThemeService);
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected email = '';
  protected password = '';
  protected showPassword = false;
  protected readonly year = new Date().getFullYear();

  private readonly auth = inject(AuthFacade);
  private readonly router = inject(Router);

  protected async submit(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    try {
      const needsPasswordChange = await this.auth.login(
        this.email,
        this.password,
      );
      await this.router.navigateByUrl(
        needsPasswordChange ? '/change-password' : '/dashboard',
      );
    } catch (error) {
      this.errorMessage.set(getApiErrorMessage(error, 'Connexion impossible.'));
    } finally {
      this.loading.set(false);
    }
  }
}
