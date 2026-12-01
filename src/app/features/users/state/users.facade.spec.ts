import { TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { NotificationService } from '../../../core/services/notification.service';
import type { UserRecord } from '../models/users.model';
import { UsersApi } from '../data-access/users.api';
import { UsersFacade } from './users.facade';

describe('UsersFacade account creation', () => {
  const user: UserRecord = {
    id: 'user-id',
    name: 'Amina Mballa',
    email: 'amina@example.com',
    roles: [
      {
        code: 'AUTHORITY',
        label: 'Autorité',
        level: 60,
        expiresAt: null,
      },
    ],
    status: 'PENDING',
    mustChangePassword: true,
    firstLoginAt: null,
    lastLoginAt: null,
    loginCount: 0,
    createdAt: '2026-01-01T00:00:00.000Z',
    updatedAt: '2026-01-01T00:00:00.000Z',
  };
  const request = {
    name: user.name,
    email: user.email,
    password: 'TemporaryPass123!',
    roleCode: 'AUTHORITY',
  };

  let api: {
    create: ReturnType<typeof vi.fn>;
    sendWelcome: ReturnType<typeof vi.fn>;
    list: ReturnType<typeof vi.fn>;
  };
  let notifications: {
    success: ReturnType<typeof vi.fn>;
    error: ReturnType<typeof vi.fn>;
  };
  let facade: UsersFacade;

  beforeEach(() => {
    api = {
      create: vi.fn().mockReturnValue(of(user)),
      sendWelcome: vi.fn().mockReturnValue(of({ message: 'sent' })),
      list: vi.fn().mockReturnValue(
        of({
          data: [user],
          meta: { page: 1, limit: 10, total: 1, totalPages: 1 },
        }),
      ),
    };
    notifications = { success: vi.fn(), error: vi.fn() };
    TestBed.configureTestingModule({
      providers: [
        UsersFacade,
        { provide: UsersApi, useValue: api },
        { provide: NotificationService, useValue: notifications },
      ],
    });
    facade = TestBed.inject(UsersFacade);
  });

  it('emails the created account identifier, roles, and temporary password', async () => {
    await expect(facade.create(request)).resolves.toBe(true);

    expect(api.sendWelcome).toHaveBeenCalledWith(user.id, request.password);
    expect(notifications.success).toHaveBeenCalledWith(
      'Le compte a été créé et le courriel de bienvenue a été envoyé.',
    );
    expect(facade.users()).toEqual([user]);
  });

  it('keeps the created account when welcome email delivery fails', async () => {
    api.sendWelcome.mockReturnValue(
      throwError(() => new Error('SMTP indisponible')),
    );

    await expect(facade.create(request)).resolves.toBe(true);

    expect(api.create).toHaveBeenCalledWith(request);
    expect(notifications.error).toHaveBeenCalledWith(
      expect.stringContaining('le courriel de bienvenue n’a pas pu être envoyé'),
    );
    expect(facade.users()).toEqual([user]);
  });
});
