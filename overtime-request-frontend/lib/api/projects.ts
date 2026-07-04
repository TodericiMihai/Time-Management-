import { apiClient } from './client';
import {
  ProjectSummary,
  ProjectValidation,
  Project,
  CreateProjectInput,
  UpdateProjectInput,
  ProjectTeamMember,
  ProjectAssignment,
  CreateProjectAssignmentInput,
  ProjectsOverview,
} from '@/types/project';

/**
 * API client for projects
 * Provides methods for fetching and validating projects
 * Follows Interface Segregation Principle - specific methods for different use cases
 */
export const projectsApi = {
  /**
   * Gets all active projects (admin use)
   */
  getActiveProjects: async (): Promise<ProjectSummary[]> => {
    return apiClient.get<ProjectSummary[]>('/projects/active');
  },

  /**
   * Gets projects assigned to a specific user through reporting lines
   * THIS IS THE PRIMARY METHOD FOR EMPLOYEES
   * Ensures users only see their authorized projects
   */
  getUserAssignedProjects: async (userId: number): Promise<ProjectSummary[]> => {
    return apiClient.get<ProjectSummary[]>(`/projects/user/${userId}/assigned`);
  },

  /**
   * Gets all projects (including archived)
   */
  getAllProjects: async (forceRefresh = false): Promise<ProjectSummary[]> => {
    const query = forceRefresh ? '?forceRefresh=true' : '';
    return apiClient.get<ProjectSummary[]>(`/projects${query}`);
  },

  /**
   * Gets a project by its code
   */
  getProjectByCode: async (code: string): Promise<ProjectSummary> => {
    return apiClient.get<ProjectSummary>(`/projects/${code}`);
  },

  /**
   * Searches projects by keyword
   */
  searchProjects: async (query: string, activeOnly = true): Promise<ProjectSummary[]> => {
    const params = new URLSearchParams({ q: query, activeOnly: String(activeOnly) });
    return apiClient.get<ProjectSummary[]>(`/projects/search?${params}`);
  },

  /**
   * Validates if a project code is valid
   */
  validateProject: async (code: string): Promise<ProjectValidation> => {
    return apiClient.get<ProjectValidation>(`/projects/validate/${code}`);
  },

  /**
   * Get all projects (admin only - no user filtering)
   * Used by admins to see all projects for reporting line assignment
   */
  getAllProjectsForAdmin: async (): Promise<ProjectSummary[]> => {
    return apiClient.get<ProjectSummary[]>('/projects/admin/all');
  },

  // ============================================
  // Project Management CRUD Operations
  // ============================================

  /**
   * Gets projects managed by a specific user (PM's projects)
   * Returns full project details for management purposes
   */
  getManagedProjects: async (managerId: number, includeArchived = false): Promise<Project[]> => {
    return apiClient.get<Project[]>(`/projects/managed/${managerId}?includeArchived=${includeArchived}`);
  },

  /**
   * Gets full project details by code
   * Used for viewing/editing project details
   */
  getProjectDetails: async (code: string): Promise<Project> => {
    return apiClient.get<Project>(`/projects/details/${code}`);
  },

  /**
   * Creates a new project (Admin/GM only)
   */
  createProject: async (data: CreateProjectInput): Promise<Project> => {
    return apiClient.post<Project>('/projects', data);
  },

  /**
   * Updates an existing project
   */
  updateProject: async (code: string, data: UpdateProjectInput): Promise<Project> => {
    return apiClient.put<Project>(`/projects/${code}`, data);
  },

  /**
   * Archives (soft deletes) a project (Admin/GM only)
   */
  deleteProject: async (code: string): Promise<void> => {
    return apiClient.delete<void>(`/projects/${code}`);
  },

  /**
   * Restores an archived project (Admin/GM only)
   */
  restoreProject: async (code: string): Promise<void> => {
    return apiClient.post<void>(`/projects/${code}/restore`, {});
  },

  // ============================================
  // Team Management (ProjectAssignment) Operations
  // ============================================

  /**
   * Gets all team members assigned to a project
   */
  getProjectTeam: async (projectCode: string): Promise<ProjectTeamMember[]> => {
    return apiClient.get<ProjectTeamMember[]>(`/projects/${projectCode}/team`);
  },

  /**
   * Assigns a user to a project
   */
  assignUserToProject: async (
    projectCode: string,
    data: CreateProjectAssignmentInput,
    assignedByUserId: number
  ): Promise<ProjectAssignment> => {
    return apiClient.post<ProjectAssignment>(`/projects/${projectCode}/team`, data, {
      headers: {
        'X-User-Id': String(assignedByUserId),
      },
    });
  },

  /**
   * Removes a user from a project
   */
  removeUserFromProject: async (projectCode: string, userId: number): Promise<void> => {
    return apiClient.delete<void>(`/projects/${projectCode}/team/${userId}`);
  },

  /**
   * Gets all project assignments for a user
   */
  getUserAssignments: async (userId: number): Promise<ProjectAssignment[]> => {
    return apiClient.get<ProjectAssignment[]>(`/projects/user/${userId}/assignments`);
  },

  // ============================================
  // GM/Admin Operations
  // ============================================

  /**
   * Gets all projects with full details in a single call (GM/Admin only)
   * Optimized endpoint that avoids N+1 queries
   */
  getAllProjectsWithDetails: async (includeArchived = false): Promise<Project[]> => {
    return apiClient.get<Project[]>(`/projects/all/details?includeArchived=${includeArchived}`);
  },

  /**
   * Gets projects overview statistics (GM/Admin only)
   * Returns counts by type, status, and other aggregate metrics
   */
  getProjectsOverview: async (): Promise<ProjectsOverview> => {
    return apiClient.get<ProjectsOverview>('/projects/overview');
  },
};
