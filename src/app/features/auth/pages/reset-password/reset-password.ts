import { Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { getApiErrorMessage } from '../../../../core/http/api-error';
import { AuthApi } from '../../data-access/auth.api';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-reset-password',
  styleUrl: './reset-password.scss',
  templateUrl: './reset-password.html',
})
export class ResetPassword {
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly successMessage = signal('');
  protected readonly token = inject(ActivatedRoute).snapshot.queryParamMap.get('token') ?? '';
  protected password = '';
  protected confirmPassword = '';

  private readonly authApi = inject(AuthApi);

  protected async submit(): Promise<void> {
    this.errorMessage.set('');
    this.successMessage.set('');
    if (!this.token) {
      this.errorMessage.set('Ce lien de réinitialisation est invalide ou incomplet.');
      return;
    }
    if (this.password !== this.confirmPassword) {
      this.errorMessage.set('Les deux mots de passe ne correspondent pas.');
      return;
    }

    this.loading.set(true);
    try {
      const response = await firstValueFrom(
        this.authApi.confirmPasswordReset({
          token: this.token,
          password: this.password,
        }),
      );
      this.successMessage.set(response.message);
      this.password = '';
      this.confirmPassword = '';
    } catch (error) {
      this.errorMessage.set(
        getApiErrorMessage(error, 'La réinitialisation du mot de passe a échoué.'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
