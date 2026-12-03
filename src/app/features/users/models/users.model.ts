export type UserStatus = 'PENDING' | 'ACTIVE' | 'SUSPENDED';
export type RegistrationPeriod = 'day' | 'week' | 'month';

export interface UserRegistrationPoint {
  period: string;
  count: number;
}

export interface UserRegistrationStats {
  period: RegistrationPeriod;
  data: UserRegistrationPoint[];
}

export interface UserRole {
  code: string;
  label: string;
  level: number;
  expiresAt: string | null;
}

export interface UserRecord {
  id: string;
  name: string;
  email: string;
  roles: UserRole[];
  status: UserStatus;
  mustChangePassword: boolean;
  firstLoginAt: string | null;
  lastLoginAt: string | null;
  loginCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface RoleRecord {
  id: string;
  code: string;
  label: string;
  level: number;
  isSystem: boolean;
  description: string | null;
  permissions: string[];
}

export interface UsersPage {
  data: UserRecord[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface UsersQuery {
  page: number;
  limit: number;
  search?: string;
  role?: string;
  status?: UserStatus | '';
}

export interface CreateUserRequest {
  name: string;
  email: string;
  password: string;
  roleCode: string;
}

export interface UpdateUserRequest {
  name: string;
  email: string;
  password?: string;
}

export const SYSTEM_ROLE_OPTIONS = [
  { code: 'SUPER_ADMIN', label: 'Super administrateur' },
  { code: 'ADMIN', label: 'Administrateur' },
  { code: 'AUTHORITY', label: 'Autorité' },
  { code: 'MUNICIPALITY', label: 'Mairie / communauté urbaine' },
  { code: 'MINTP', label: 'MINTP - Travaux publics' },
  { code: 'PARTNER', label: 'Partenaire officiel' },
  { code: 'DRIVER', label: 'Conducteur' },
] as const;