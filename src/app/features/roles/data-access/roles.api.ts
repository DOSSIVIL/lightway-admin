import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { environment } from '../../../../environments/environment';
import type { AdminRole, PermissionRecord } from '../models/role.model';

@Injectable({ providedIn: 'root' })
export class RolesApi {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}`;

  list() {
    return this.http.get<AdminRole[]>(`${this.baseUrl}/roles`);
  }

  /** Remplace l'ensemble des droits d'un rôle (cases cochées). */
  replacePermissions(id: string, permissionCodes: string[]) {
    return this.http.put<AdminRole>(`${this.baseUrl}/roles/${id}/permissions`, { permissionCodes });
  }

  listPermissions() {
    return this.http.get<PermissionRecord[]>(`${this.baseUrl}/permissions`);
  }
}
