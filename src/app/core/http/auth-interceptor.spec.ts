import {
  HttpClient,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { AuthService } from '../auth/auth.service';
import { authInterceptor } from './auth-interceptor';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let auth: AuthService;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.saveSession({
      accessToken: 'test-access-token',
      email: 'admin@example.com',
      mustChangePassword: false,
    });
  });

  afterEach(() => {
    httpTesting.verify();
    auth.clearSession();
  });

  it('sends the Bearer token with protected API requests', () => {
    http.get('/api/users').subscribe();

    const request = httpTesting.expectOne('/api/users');
    expect(request.request.headers.get('Authorization')).toBe(
      'Bearer test-access-token',
    );
    request.flush([]);
  });

  it('does not send the token to the public login endpoint', () => {
    http.post('/api/auth/login', {}).subscribe();

    const request = httpTesting.expectOne('/api/auth/login');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });
});
