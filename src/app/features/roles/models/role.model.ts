export interface AdminRole {
  id: string;
  code: string;
  label: string;
  level: number;
  isSystem: boolean;
  description: string | null;
  permissions: string[];
}

export interface PermissionRecord {
  id: string;
  code: string;
  resource: string;
  action: string;
  description: string | null;
}
