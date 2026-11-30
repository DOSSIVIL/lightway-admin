import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../../../core/auth/auth.service';
import { getApiErrorMessage } from '../../../../core/http/api-error';
import { AuthFacade } from '../../state/auth.facade';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-change-password',
  styleUrl: './change-password.scss',
  templateUrl: './change-password.html',
})
export class ChangePassword {
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly auth = inject(AuthService);
  protected currentPassword = '';
  protected newPassword = '';
  protected confirmPassword = '';

  private readonly authFacade = inject(AuthFacade);
  private readonly router = inject(Router);

  protected async submit(): Promise<void> {
    this.errorMessage.set('');
    if (this.newPassword !== this.confirmPassword) {
      this.errorMessage.set('Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    this.loading.set(true);
    try {
      await this.authFacade.changePassword(
        this.currentPassword,
        this.newPassword,
      );
      await this.router.navigateByUrl('/dashboard');
    } catch (error) {
      this.errorMessage.set(
        getApiErrorMessage(error, 'La modification du mot de passe a échoué.'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
