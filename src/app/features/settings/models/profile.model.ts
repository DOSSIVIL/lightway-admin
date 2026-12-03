export type ProfileStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';

export interface ProfileRole {
  code: string;
  label: string;
  level: number;
  expiresAt: string | null;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  avatarUrl: string | null;
  status: ProfileStatus;
  mustChangePassword: boolean;
  firstLoginAt: string | null;
  lastLoginAt: string | null;
  loginCount: number;
  createdAt: string;
  roles: ProfileRole[];
}
