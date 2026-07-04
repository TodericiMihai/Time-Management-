import { apiClient } from "./client";
import {
  Task,
  TaskSummary,
  TimeEntry,
  TimeTrackingStats,
  CreateTaskInput,
  UpdateTaskInput,
  CreateTimeEntryInput,
  UpdateTimeEntryInput,
  UserProject,
  PagedResult,
  TaskPriorityValues,
  TaskStatusValues,
} from "@/types/time-tracking";

interface PaginationParams {
  pageNumber?: number;
  pageSize?: number;
  isArchived?: boolean;
  projectId?: string;
  userId?: number;
  searchQuery?: string;
}

// ============================================================================
// TASKS API
// ============================================================================

/**
 * Create a new task
 * @param userId The user ID who will own the task (task assignee)
 * @param data Task creation data
 * @param assignedByUserId Optional: The PM/GM/Admin user ID who is assigning the task to another user
 */
export async function createTask(
  userId: number,
  data: CreateTaskInput,
  assignedByUserId?: number
): Promise<Task> {
  const headers: Record<string, string> = {
    "X-User-Id": userId.toString(),
  };

  if (assignedByUserId !== undefined) {
    headers["X-Assigned-By-Id"] = assignedByUserId.toString();
  }

  // Convert priority string to numeric value for backend
  const apiData = {
    ...data,
    priority: data.priority ? TaskPriorityValues[data.priority] : undefined,
  };

  return apiClient.post<Task>("/tasks", apiData, { headers });
}

/**
 * Get task by ID
 */
export async function getTaskById(id: number): Promise<Task> {
  return apiClient.get<Task>(`/tasks/${id}`);
}

/**
 * Get user's tasks with pagination and filters
 */
export async function getUserTasks(
  userId: number,
  params?: PaginationParams
): Promise<PagedResult<TaskSummary>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());
  if (params?.isArchived !== undefined) queryParams.append("isArchived", params.isArchived.toString());
  if (params?.projectId) queryParams.append("projectId", params.projectId);

  const queryString = queryParams.toString();
  const endpoint = `/tasks/user/${userId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<TaskSummary>>(endpoint);
}

/**
 * Update a task
 */
export async function updateTask(
  id: number,
  data: UpdateTaskInput,
  userId: number
): Promise<Task> {
  // Convert status and priority strings to numeric values for backend
  const apiData = {
    ...data,
    status: data.status ? TaskStatusValues[data.status] : undefined,
    priority: data.priority ? TaskPriorityValues[data.priority] : undefined,
  };

  return apiClient.put<Task>(`/tasks/${id}`, apiData, {
    headers: {
      "X-User-Id": userId.toString(),
    },
  });
}

/**
 * Archive a task
 */
export async function archiveTask(id: number, userId: number): Promise<void> {
  return apiClient.post<void>(`/tasks/${id}/archive`, {}, {
    headers: {
      "X-User-Id": userId.toString(),
    },
  });
}

/**
 * Unarchive a task
 */
export async function unarchiveTask(id: number, userId: number): Promise<void> {
  return apiClient.post<void>(`/tasks/${id}/unarchive`, {}, {
    headers: {
      "X-User-Id": userId.toString(),
    },
  });
}

/**
 * Delete a task
 */
export async function deleteTask(id: number): Promise<void> {
  return apiClient.delete<void>(`/tasks/${id}`);
}

/**
 * Get user's time tracking statistics
 */
export async function getUserTaskStatistics(
  userId: number
): Promise<TimeTrackingStats> {
  return apiClient.get<TimeTrackingStats>(`/tasks/user/${userId}/statistics`);
}

/**
 * Get team tasks (for PM/GM)
 * @param managerId The manager's user ID
 * @param params Pagination and filter parameters including optional projectId and userId
 */
export async function getTeamTasks(
  managerId: number,
  params?: PaginationParams
): Promise<PagedResult<TaskSummary>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());
  if (params?.isArchived !== undefined) queryParams.append("isArchived", params.isArchived.toString());
  if (params?.projectId) queryParams.append("projectId", params.projectId);
  if (params?.userId) queryParams.append("userId", params.userId.toString());
  if (params?.searchQuery) queryParams.append("searchQuery", params.searchQuery);

  const queryString = queryParams.toString();
  const endpoint = `/tasks/team/${managerId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<TaskSummary>>(endpoint);
}

/**
 * Get team statistics (for PM/GM)
 * @param managerId The manager's user ID
 * @param filters Optional project and user filters
 */
export async function getTeamTaskStatistics(
  managerId: number,
  filters?: { projectId?: string; userId?: number }
): Promise<TimeTrackingStats> {
  const queryParams = new URLSearchParams();

  if (filters?.projectId) queryParams.append("projectId", filters.projectId);
  if (filters?.userId) queryParams.append("userId", filters.userId.toString());

  const queryString = queryParams.toString();
  const endpoint = `/tasks/team/${managerId}/statistics${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<TimeTrackingStats>(endpoint);
}

/**
 * Get all tasks for a project (for PM/GM/Admin)
 * @param projectId The project code/ID
 * @param userId The requesting user's ID (must have access to project)
 * @param params Pagination and filter parameters
 */
export async function getProjectTasks(
  projectId: string,
  userId: number,
  params?: { pageNumber?: number; pageSize?: number; isArchived?: boolean }
): Promise<PagedResult<TaskSummary>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());
  if (params?.isArchived !== undefined) queryParams.append("isArchived", params.isArchived.toString());

  const queryString = queryParams.toString();
  const endpoint = `/tasks/project/${encodeURIComponent(projectId)}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<TaskSummary>>(endpoint, {
    headers: {
      "X-User-Id": userId.toString(),
    },
  });
}

// ============================================================================
// TIME ENTRIES API
// ============================================================================

/**
 * Create a time entry (user ID derived from JWT token on backend)
 */
export async function createTimeEntry(
  data: CreateTimeEntryInput
): Promise<TimeEntry> {
  return apiClient.post<TimeEntry>("/timeentries", data);
}

/**
 * Get time entry by ID
 */
export async function getTimeEntryById(id: number): Promise<TimeEntry> {
  return apiClient.get<TimeEntry>(`/timeentries/${id}`);
}

/**
 * Get time entries for a task
 */
export async function getTaskTimeEntries(
  taskId: number,
  params?: { pageNumber?: number; pageSize?: number }
): Promise<PagedResult<TimeEntry>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());

  const queryString = queryParams.toString();
  const endpoint = `/timeentries/task/${taskId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<TimeEntry>>(endpoint);
}

/**
 * Get current user's time entries for a date range (user ID derived from JWT token)
 */
export async function getMyTimeEntries(
  startDate: string,
  endDate: string
): Promise<TimeEntry[]> {
  const queryParams = new URLSearchParams({
    startDate,
    endDate,
  });

  return apiClient.get<TimeEntry[]>(`/timeentries/my-entries?${queryParams.toString()}`);
}

/**
 * Get current user's time entries for a specific date (user ID derived from JWT token)
 */
export async function getMyDailyTimeEntries(date: string): Promise<TimeEntry[]> {
  const queryParams = new URLSearchParams({ date });

  return apiClient.get<TimeEntry[]>(`/timeentries/my-entries/daily?${queryParams.toString()}`);
}

/**
 * Update a time entry
 */
export async function updateTimeEntry(
  id: number,
  data: UpdateTimeEntryInput
): Promise<TimeEntry> {
  return apiClient.put<TimeEntry>(`/timeentries/${id}`, data);
}

/**
 * Delete a time entry
 */
export async function deleteTimeEntry(id: number): Promise<void> {
  return apiClient.delete<void>(`/timeentries/${id}`);
}

// ============================================================================
// USER PROJECTS API (via ReportingLines)
// ============================================================================

/**
 * Get user's assigned projects (from ReportingLines)
 */
export async function getUserProjects(userId: number): Promise<UserProject[]> {
  return apiClient.get<UserProject[]>(`/reportinglines/user/${userId}/projects`);
}

// ============================================================================
// GM/ADMIN API - All Teams Access
// ============================================================================

/**
 * Get all team tasks across ALL projects (GM/Admin only)
 * Unlike getTeamTasks which filters by managed projects, this returns all tasks
 * @param params Pagination and filter parameters
 */
export async function getAllTeamTasks(
  params?: PaginationParams
): Promise<PagedResult<TaskSummary>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("pageNumber", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("pageSize", params.pageSize.toString());
  if (params?.isArchived !== undefined) queryParams.append("isArchived", params.isArchived.toString());
  if (params?.projectId) queryParams.append("projectId", params.projectId);
  if (params?.userId) queryParams.append("userId", params.userId.toString());
  if (params?.searchQuery) queryParams.append("searchQuery", params.searchQuery);

  const queryString = queryParams.toString();
  const endpoint = `/tasks/all-teams${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<TaskSummary>>(endpoint);
}

/**
 * Get statistics across ALL projects (GM/Admin only)
 * @param filters Optional project and user filters
 */
export async function getAllTeamStatistics(
  filters?: { projectId?: string; userId?: number }
): Promise<TimeTrackingStats> {
  const queryParams = new URLSearchParams();

  if (filters?.projectId) queryParams.append("projectId", filters.projectId);
  if (filters?.userId) queryParams.append("userId", filters.userId.toString());

  const queryString = queryParams.toString();
  const endpoint = `/tasks/all-teams/statistics${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<TimeTrackingStats>(endpoint);
}
