import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type {
  ChangePasswordRequest,
  LoginRequest,
  LoginResponse,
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
}