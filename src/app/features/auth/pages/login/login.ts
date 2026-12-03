import { DOCUMENT } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../../environments/environment';
import { getApiErrorMessage } from '../../../../core/http/api-error';
import { AuthApi } from '../../data-access/auth.api';
import { AuthFacade } from '../../state/auth.facade';

@Component({
  imports: [FormsModule, RouterLink],
  selector: 'lw-login',
  styleUrl: './login.scss',
  templateUrl: './login.html',
})
export class Login implements OnInit {
  protected readonly loading = signal(false);
  protected readonly errorMessage = signal('');
  protected readonly resetMessage = signal('');
  protected readonly resetMode = signal(false);
  protected email = '';
  protected password = '';
  protected showPassword = false;

  private readonly auth = inject(AuthFacade);
  private readonly authApi = inject(AuthApi);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  private readonly document = inject(DOCUMENT);

  async ngOnInit(): Promise<void> {
    const params = await firstValueFrom(this.route.queryParamMap);
    const oauthError = params.get('oauth_error');
    if (oauthError) {
      this.errorMessage.set(
        oauthError === 'account'
          ? 'Cette adresse Google doit correspondre à un compte LightWay actif, déjà vérifié et autorisé.'
          : 'La connexion Google a échoué. Vérifiez les identifiants OAuth et l’adresse de retour configurée.',
      );
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true,
      });
      return;
    }

    const code = params.get('oauth_code');
    if (!code) {
      return;
    }

    this.loading.set(true);
    try {
      const needsPasswordChange =
        await this.auth.exchangeGoogleCode(code);
      await this.router.navigateByUrl(
        needsPasswordChange ? '/change-password' : '/dashboard',
        { replaceUrl: true },
      );
    } catch (error) {
      this.errorMessage.set(
        getApiErrorMessage(error, 'La connexion Google a échoué.'),
      );
      await this.router.navigate([], {
        relativeTo: this.route,
        queryParams: {},
        replaceUrl: true,
      });
    } finally {
      this.loading.set(false);
    }
  }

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

  protected loginWithGoogle(): void {
    this.errorMessage.set('');
    this.document.defaultView?.location.assign(
      `${environment.apiUrl}/oauth2/authorization/google`,
    );
  }

  protected showPasswordReset(): void {
    this.errorMessage.set('');
    this.resetMessage.set('');
    this.resetMode.set(true);
  }

  protected showLogin(): void {
    this.errorMessage.set('');
    this.resetMessage.set('');
    this.resetMode.set(false);
  }

  protected async requestPasswordReset(): Promise<void> {
    this.loading.set(true);
    this.errorMessage.set('');
    this.resetMessage.set('');
    try {
      const response = await firstValueFrom(
        this.authApi.requestPasswordReset({ email: this.email }),
      );
      this.resetMessage.set(response.message);
    } catch (error) {
      this.errorMessage.set(
        getApiErrorMessage(error, 'Impossible d’envoyer la demande de réinitialisation.'),
      );
    } finally {
      this.loading.set(false);
    }
  }
}
