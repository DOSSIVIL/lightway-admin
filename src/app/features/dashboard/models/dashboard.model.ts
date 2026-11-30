import type { UserRecord } from '../../users/models/users.model';

export interface DashboardOverview {
  totalUsers: number;
  activeUsers: number;
  pendingUsers: number;
  suspendedUsers: number;
  recentUsers: UserRecord[];
}