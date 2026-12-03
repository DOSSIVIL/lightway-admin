import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { environment } from '../../../../environments/environment';
import type { Profile } from '../models/profile.model';

@Injectable({ providedIn: 'root' })
export class ProfileApi {
  private readonly http = inject(HttpClient);

  getCurrentProfile(): Promise<Profile> {
    return firstValueFrom(
      this.http.get<Profile>(`${environment.apiUrl}/profile/me`),
    );
  }
}
