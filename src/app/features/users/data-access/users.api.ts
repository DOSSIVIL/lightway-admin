import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type {
  CreateUserRequest,
  RegistrationPeriod,
  RoleRecord,
  UpdateUserRequest,
  UserRegistrationStats,
  UserRecord,
  UserStatus,
  UsersPage,
  UsersQuery,
} from '../models/users.model';

@Injectable({ providedIn: 'root' })
export class UsersApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}`;

  list(query: UsersQuery) {
    let params = new HttpParams()
      .set('page', query.page)
      .set('limit', query.limit);
    if (query.search?.trim()) {
      params = params.set('search', query.search.trim());
    }
    if (query.role) {
      params = params.set('role', query.role);
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    return this.http.get<UsersPage>(`${this.baseUrl}/users`, { params });
  }

  getRegistrationStats(period: RegistrationPeriod) {
    return this.http.get<UserRegistrationStats>(
      `${this.baseUrl}/users/analytics/registrations`,
      { params: new HttpParams().set('period', period) },
    );
  }

  exportRegistrationWorkbook(period: RegistrationPeriod) {
    const responseType = 'blob' as const;
    return this.http.get(
      `${this.baseUrl}/users/analytics/registrations/export`,
      {
        params: new HttpParams().set('period', period),
        responseType,
      },
    );
  }

  getRoles() {
    return this.http.get<RoleRecord[]>(`${this.baseUrl}/roles`);
  }

  create(request: CreateUserRequest) {
    return this.http.post<UserRecord>(`${this.baseUrl}/users`, request);
  }

  sendWelcome(userId: string, temporaryPassword: string) {
    return this.http.post<{ message: string }>(`${this.baseUrl}/mail/welcome`, {
      userId,
      temporaryPassword,
    });
  }

  update(id: string, request: UpdateUserRequest) {
    return this.http.patch<UserRecord>(`${this.baseUrl}/users/${id}`, request);
  }

  delete(id: string) {
    return this.http.delete<void>(`${this.baseUrl}/users/${id}`);
  }

  setStatus(id: string, status: Extract<UserStatus, 'ACTIVE' | 'SUSPENDED'>) {
    return this.http.patch<UserRecord>(`${this.baseUrl}/users/${id}/status`, {
      status,
    });
  }

  assignRole(id: string, roleCode: string) {
    return this.http.post<UserRecord>(`${this.baseUrl}/users/${id}/roles`, {
      roleCode,
    });
  }

  revokeRole(id: string, roleId: string) {
    return this.http.delete<UserRecord>(
      `${this.baseUrl}/users/${id}/roles/${roleId}`,
    );
  }
}