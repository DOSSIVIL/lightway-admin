import { Routes } from '@angular/router';
import {
  authenticatedGuard,
  guestGuard,
  passwordChangeGuard,
} from './core/auth/auth.guards';

export const routes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () =>
      import('./features/auth/pages/login/login').then((module) => module.Login),
  },
  {
    path: 'change-password',
    canActivate: [passwordChangeGuard],
    loadComponent: () =>
      import('./features/auth/pages/change-password/change-password').then(
        (module) => module.ChangePassword,
      ),
  },
  {
    path: 'reset-password',
    loadComponent: () =>
      import('./features/auth/pages/reset-password/reset-password').then(
        (module) => module.ResetPassword,
      ),
  },
  {
    path: '',
    canActivate: [authenticatedGuard],
    loadComponent: () =>
      import('./layout/main-layout/main-layout.component').then(
        (module) => module.MainLayoutComponent,
      ),
    children: [
      {
        path: '',
        pathMatch: 'full',
        redirectTo: 'dashboard',
      },
      {
        path: 'dashboard',
        loadChildren: () =>
          import('./features/dashboard/dashboard.routes').then(
            (module) => module.dashboardRoutes,
          ),
      },
      {
        path: 'users',
        loadComponent: () =>
          import('./features/users/pages/users-list/users-list').then(
            (module) => module.UsersList,
          ),
      },
      {
        path: 'roles',
        loadComponent: () =>
          import('./features/roles/pages/roles-list/roles-list').then(
            (module) => module.RolesList,
          ),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/pages/profile/profile').then(
            (module) => module.Profile,
          ),
      },
      {
        path: 'settings',
        loadComponent: () =>
          import('./features/settings/pages/settings').then(
            (module) => module.Settings,
          ),
      },
    ],
  },
  { path: '**', redirectTo: 'dashboard' },
];
