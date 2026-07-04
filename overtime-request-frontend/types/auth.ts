export type UserRole = "User" | "PM" | "GM" | "Admin";

export interface User {
  id: number;
  entraObjectId?: string;
  upn: string;
  displayName: string;
  role: UserRole;
  isActive: boolean;
  canAccessStatistics: boolean;
  canFinalApproveOvertime: boolean;
}

export interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}
