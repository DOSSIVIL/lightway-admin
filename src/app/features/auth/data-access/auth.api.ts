import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type {
  ConfirmPasswordResetRequest,
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
  PasswordResetRequest,
} from '../models/auth.model';

@Injectable({ providedIn: 'root' })
export class AuthApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/auth`;

  login(credentials: LoginRequest) {
    return this.http.post<LoginResponse>(`${this.baseUrl}/login`, credentials);
  }

  changePassword(request: ChangePasswordRequest) {
    return this.http.post<LoginResponse>(
      `${this.baseUrl}/change-password`,
      request,
    );
  }

  exchangeGoogleCode(code: string) {
    return this.http.post<LoginResponse>(
      `${this.baseUrl}/google/exchange`,
      { code },
    );
  }

  requestPasswordReset(request: PasswordResetRequest) {
    return this.http.post<{ message: string }>(
      `${this.baseUrl}/password-reset`,
      request,
    );
  }

  confirmPasswordReset(request: ConfirmPasswordResetRequest) {
    return this.http.post<{ message: string }>(
      `${this.baseUrl}/password-reset/confirm`,
      request,
    );
  }
}