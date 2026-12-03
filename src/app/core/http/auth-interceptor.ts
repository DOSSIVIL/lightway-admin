import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { AuthService } from '../auth/auth.service';

const PUBLIC_ENDPOINTS = [
  '/auth/login',
  '/auth/google/exchange',
  '/auth/password-reset',
  '/auth/password-reset/confirm',
  '/mail/reset-password',
  '/mail/reset-password/confirm',
];

export const authInterceptor: HttpInterceptorFn = (request, next) => {
  const token = inject(AuthService).accessToken;
  const isApiRequest = request.url.startsWith(`${environment.apiUrl}/`);
  const isPublicRequest = PUBLIC_ENDPOINTS.some((endpoint) =>
    request.url.endsWith(endpoint),
  );

  if (!token || !isApiRequest || isPublicRequest) {
    return next(request);
  }

  return next(
    request.clone({
      setHeaders: { Authorization: `Bearer ${token}` },
    }),
  );
};
