export interface PMStatistics {
  totalTeamMembers: number;
  pendingApprovals: number;
  thisMonthTotalHours: number;
  activeProjects: number;
  employeeBreakdowns: EmployeeBreakdown[];
  projectBreakdowns: ProjectBreakdown[];
}

export interface EmployeeBreakdown {
  employeeId: number;
  employeeName: string;
  pendingCount: number;
  approvedCount: number;
  totalHours: number;
  totalEstimatedHours: number;
  totalApprovedHours: number;
}

export interface ProjectBreakdown {
  projectId: string;
  projectName: string;
  requestCount: number;
  totalHours: number;
  approvedCount: number;
}
