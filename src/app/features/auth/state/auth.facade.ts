import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { AuthService } from '../../../core/auth/auth.service';
import { AuthApi } from '../data-access/auth.api';

@Injectable({ providedIn: 'root' })
export class AuthFacade {
  private readonly authApi = inject(AuthApi);
  private readonly authService = inject(AuthService);

  async login(email: string, password: string): Promise<boolean> {
    const response = await firstValueFrom(
      this.authApi.login({ email, password }),
    );
    this.authService.saveSession({
      accessToken: response.accessToken,
      email: response.email,
      mustChangePassword: response.mustChangePassword,
    });
    return response.mustChangePassword;
  }

  async exchangeGoogleCode(code: string): Promise<boolean> {
    const response = await firstValueFrom(
      this.authApi.exchangeGoogleCode(code),
    );
    this.authService.saveSession({
      accessToken: response.accessToken,
      email: response.email,
      mustChangePassword: response.mustChangePassword,
    });
    return response.mustChangePassword;
  }

  async changePassword(
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const session = this.authService.session();
    if (!session) {
      throw new Error('Votre session a expiré. Veuillez vous reconnecter.');
    }

    const response = await firstValueFrom(
      this.authApi.changePassword({ currentPassword, newPassword }),
    );
    this.authService.saveSession({
      ...session,
      accessToken: response.accessToken,
      mustChangePassword: response.mustChangePassword,
    });
  }

  logout(): void {
    this.authService.clearSession();
  }
}