/**
 * Simplified project summary with PM info
 * Matches ProjectSummaryDto from backend
 */
export interface ProjectSummary {
  projectCode: string;
  projectDescription: string;
  projectManagerId: number | null;
  projectManagerName: string | null;
}

/**
 * Full project details - Matches ProjectDto from backend
 * Used for project management (CRUD operations)
 */
export interface Project {
  id: number;
  projectCode: string;
  projectDescription: string;
  projectManagerId: number | null;
  projectManagerName: string | null;
  startDate: string | null;
  endDate: string | null;
  createdAt: string | null;
  updatedAt: string | null;
  projectType: string | null; // "P" = Project, "S" = Service
  location: string | null;
  isArchived: boolean;
  isActive: boolean;
}

/**
 * Create project input - Matches CreateProjectDto from backend
 */
export interface CreateProjectInput {
  projectCode: string;
  projectDescription: string;
  projectManagerId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  projectType?: string | null;
  location?: string | null;
}

/**
 * Update project input - Matches UpdateProjectDto from backend
 * All fields are optional - only provided fields will be updated
 */
export interface UpdateProjectInput {
  projectDescription?: string | null;
  projectManagerId?: number | null;
  startDate?: string | null;
  endDate?: string | null;
  projectType?: string | null;
  location?: string | null;
}

/**
 * Project validation response
 */
export interface ProjectValidation {
  projectCode: string;
  isValid: boolean;
  message: string;
}

// ============================================
// Project Assignment Types
// ============================================

/**
 * Project assignment response - Matches ProjectAssignmentDto from backend
 */
export interface ProjectAssignment {
  id: number;
  projectCode: string;
  projectDescription: string;
  userId: number;
  userName: string;
  userEmail: string;
  userRole: string;
  assignedByUserId: number;
  assignedByName: string;
  assignedAt: string;
  isActive: boolean;
}

/**
 * Project team member - Matches ProjectTeamMemberDto from backend
 */
export interface ProjectTeamMember {
  userId: number;
  displayName: string;
  email: string;
  role: string;
  assignedAt: string;
  assignedBy: string;
}

/**
 * Create project assignment input - Matches CreateProjectAssignmentDto from backend
 */
export interface CreateProjectAssignmentInput {
  userId: number;
}

// ============================================
// Projects Overview Types (GM/Admin)
// ============================================

/**
 * Projects overview statistics - Matches ProjectsOverviewDto from backend
 * Used for GM/Admin dashboard
 */
export interface ProjectsOverview {
  totalProjects: number;
  activeProjects: number;
  archivedProjects: number;
  projectsByType: ProjectTypeCount[];
  statusBreakdown: ProjectStatusBreakdown;
  totalTeamMembers: number;
  projectsWithoutManager: number;
}

/**
 * Project count by type - Matches ProjectTypeCountDto from backend
 */
export interface ProjectTypeCount {
  projectType: string | null;
  typeDisplayName: string;
  count: number;
}

/**
 * Project status breakdown - Matches ProjectStatusBreakdownDto from backend
 */
export interface ProjectStatusBreakdown {
  currentlyActive: number;
  notStarted: number;
  completed: number;
  noDatesSet: number;
}
