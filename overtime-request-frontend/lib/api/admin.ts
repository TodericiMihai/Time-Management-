import { apiClient } from "./client";
import { User, UserRole } from "@/types/auth";

// ============================================================================
// Type Definitions
// ============================================================================

export interface CreateUserDto {
  upn: string;
  displayName: string;
  role: UserRole;
  canAccessStatistics?: boolean;
  canFinalApproveOvertime?: boolean;
}

export interface UpdateUserDto {
  displayName?: string;
  role?: UserRole;
  isActive?: boolean;
  canAccessStatistics?: boolean;
  canFinalApproveOvertime?: boolean;
}

export type ManagerRole = "PM" | "GM";

export interface ReportingLine {
  id: number;
  reporter: User;
  manager: User;
  managerRole: ManagerRole;
  projectId: string;
}

export interface CreateReportingLineDto {
  reporterId: number;
  managerId: number;
  managerRole: ManagerRole;
  projectId: string;
}

export interface UpdateReportingLineDto {
  managerId?: number;
  managerRole?: ManagerRole;
  projectId?: string;
}

export interface BulkCreateReportingLineDto {
  reporterIds: number[];
  managerId: number;
  managerRole: ManagerRole;
  gmId: number;
  projectId: string;
}

export interface ReportingLineWithProject extends ReportingLine {
  projectId: string;
  projectName?: string;
}

// ============================================================================
// User Management API
// ============================================================================

/**
 * Get all users
 */
export async function getAllUsers(): Promise<User[]> {
  return apiClient.get<User[]>("/users");
}

/**
 * Get a single user by ID
 */
export async function getUserById(id: number): Promise<User> {
  return apiClient.get<User>(`/users/${id}`);
}

/**
 * Get a user by Entra Object ID
 */
export async function getUserByEntraId(entraObjectId: string): Promise<User> {
  return apiClient.get<User>(`/users/entra/${entraObjectId}`);
}

/**
 * Create a new user
 */
export async function createUser(data: CreateUserDto): Promise<User> {
  return apiClient.post<User>("/users", data);
}

/**
 * Update an existing user
 */
export async function updateUser(id: number, data: UpdateUserDto): Promise<User> {
  return apiClient.put<User>(`/users/${id}`, data);
}

// ============================================================================
// Reporting Lines Management API
// ============================================================================

/**
 * Get all reporting lines
 */
export async function getAllReportingLines(): Promise<ReportingLine[]> {
  return apiClient.get<ReportingLine[]>("/reportinglines");
}

/**
 * Get a single reporting line by ID
 */
export async function getReportingLineById(id: number): Promise<ReportingLine> {
  return apiClient.get<ReportingLine>(`/reportinglines/${id}`);
}

/**
 * Get all direct reports for a manager
 */
export async function getReportingLinesByManager(managerId: number): Promise<ReportingLine[]> {
  return apiClient.get<ReportingLine[]>(`/reportinglines/manager/${managerId}`);
}

/**
 * Get the manager that a specific person reports to
 */
export async function getReportingLineByReporter(reporterId: number): Promise<ReportingLine> {
  return apiClient.get<ReportingLine>(`/reportinglines/reporter/${reporterId}`);
}

/**
 * Create a new reporting line (establish manager-reporter relationship)
 */
export async function createReportingLine(data: CreateReportingLineDto): Promise<ReportingLine> {
  return apiClient.post<ReportingLine>("/reportinglines", data);
}

/**
 * Update an existing reporting line
 */
export async function updateReportingLine(
  id: number,
  data: UpdateReportingLineDto
): Promise<ReportingLine> {
  return apiClient.put<ReportingLine>(`/reportinglines/${id}`, data);
}

/**
 * Delete a reporting line
 */
export async function deleteReportingLine(id: number): Promise<void> {
  return apiClient.delete<void>(`/reportinglines/${id}`);
}

/**
 * Create multiple reporting lines at once (bulk operation)
 * Used when assigning multiple users to the same PM on a project
 */
export async function bulkCreateReportingLines(
  data: BulkCreateReportingLineDto
): Promise<ReportingLine[]> {
  return apiClient.post<ReportingLine[]>("/reportinglines/bulk", data);
}
