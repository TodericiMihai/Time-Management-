// Time Tracking Type Definitions

// Task Status and Priority Types
export type TaskStatus = 'ToDo' | 'InProgress' | 'Completed';
export type TaskPriority = 'Low' | 'Medium' | 'High' | 'Critical';

// Numeric values for API communication (matching backend enum values)
export const TaskStatusValues: Record<TaskStatus, number> = {
  ToDo: 0,
  InProgress: 1,
  Completed: 2,
};

export const TaskPriorityValues: Record<TaskPriority, number> = {
  Low: 0,
  Medium: 1,
  High: 2,
  Critical: 3,
};

export interface Task {
  id: number;
  userId: number;
  userName: string;
  projectId: string;
  projectName: string;
  projectCode: string;
  projectDescription: string;
  projectStartDate?: string;
  projectEndDate?: string;
  taskName: string;
  description?: string;
  startDate: string;
  endDate: string;
  estimatedHours: number;
  actualHours: number;
  status: TaskStatus;
  statusDisplay: string;
  priority: TaskPriority;
  priorityDisplay: string;
  isArchived: boolean;
  createdAt: string;
  updatedAt: string;
  archivedAt?: string;
  recentTimeEntries: TimeEntry[];
}

export interface TaskSummary {
  id: number;
  userId: number;
  userName: string;
  projectId: string;
  projectName: string;
  taskName: string;
  description?: string;
  startDate: string;
  endDate: string;
  estimatedHours: number;
  actualHours: number;
  hoursRemaining: number;
  percentComplete: number;
  status: TaskStatus;
  statusDisplay: string;
  priority: TaskPriority;
  priorityDisplay: string;
  isArchived: boolean;
}

export interface TimeEntry {
  id: number;
  taskId: number;
  taskName: string;
  userId: number;
  userName: string;
  date: string;
  hours: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface TimeTrackingStats {
  totalTasks: number;
  activeTasks: number;
  archivedTasks: number;
  totalProjects: number;
  totalEstimatedHours: number;
  totalActualHours: number;
  totalHoursToday: number;
  totalHoursThisWeek: number;
  totalHoursThisMonth: number;
  activeEstimatedHours: number;
  activeActualHours: number;
  archivedEstimatedHours: number;
  archivedActualHours: number;
  teamMemberCount: number;
  teamMembers: TeamMember[];
  projectBreakdown: ProjectTime[];
}

export interface TeamMember {
  userId: number;
  userName: string;
}

export interface ProjectTime {
  projectId: string;
  projectName: string;
  taskCount: number;
  totalHours: number;
  estimatedHours: number;
  isArchived: boolean;
}

export interface CreateTaskInput {
  projectId: string;
  taskName: string;
  description?: string;
  startDate: string;
  endDate: string;
  estimatedHours: number;
  priority?: TaskPriority;
}

export interface UpdateTaskInput {
  taskName?: string;
  description?: string;
  startDate?: string;
  endDate?: string;
  estimatedHours?: number;
  status?: TaskStatus;
  priority?: TaskPriority;
}

export interface CreateTimeEntryInput {
  taskId: number;
  date: string;
  hours: number;
  notes?: string;
}

export interface UpdateTimeEntryInput {
  hours: number;
  notes?: string;
}

export interface UserProject {
  projectId: string;
  projectCode: string;
  projectDescription: string;
  startDate?: string;
  endDate?: string;
  isActive: boolean;
}

// Pagination types (reuse from common)
export interface PaginationInfo {
  currentPage: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

export interface PagedResult<T> {
  data: T[];
  pagination: PaginationInfo;
}

// Task Status Statistics
export interface TaskStatusStatistics {
  totalTasks: number;
  toDoCount: number;
  inProgressCount: number;
  completedCount: number;
  lowPriorityCount: number;
  mediumPriorityCount: number;
  highPriorityCount: number;
  criticalPriorityCount: number;
  statusPriorityMatrix: Record<string, Record<string, number>>;
}
