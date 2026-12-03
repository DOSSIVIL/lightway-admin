import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';
import { Router } from '@angular/router';
import { AuthService } from './auth.service';

export const authenticatedGuard: CanActivateFn = () => {
  const session = inject(AuthService).session();
  const router = inject(Router);

  if (!session) {
    return router.createUrlTree(['/login']);
  }
  if (session.mustChangePassword) {
    return router.createUrlTree(['/change-password']);
  }
  return true;
};

export const guestGuard: CanActivateFn = (route) => {
  const session = inject(AuthService).session();
  const router = inject(Router);
  if (route.queryParamMap.has('oauth_code') || route.queryParamMap.has('oauth_error')) {
    return true;
  }
  if (!session) {
    return true;
  }
  return router.createUrlTree([
    session.mustChangePassword ? '/change-password' : '/dashboard',
  ]);
};

export const passwordChangeGuard: CanActivateFn = () => {
  const session = inject(AuthService).session();
  const router = inject(Router);
  if (!session) {
    return router.createUrlTree(['/login']);
  }
  return session.mustChangePassword
    ? true
    : router.createUrlTree(['/dashboard']);
};
