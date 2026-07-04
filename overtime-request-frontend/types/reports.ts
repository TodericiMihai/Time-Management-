/**
 * Report types for GM Hours Worked Reports
 * Follows Single Responsibility Principle - only represents report data structures
 */

export type ReportPeriod = "day" | "week" | "month" | "year";
export type UserRoleFilter = "User" | "PM" | "GM" | "All";

export interface HoursWorkedReportRequest {
  period: ReportPeriod;
  startDate: string; // ISO date string
  endDate: string;
  userId?: number;
  userIds?: number[];
  role?: UserRoleFilter;
  projectId?: string;
  projectIds?: string[];
}

export interface HoursWorkedReportResponse {
  period: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: HoursWorkedSummary;
  entries: HoursWorkedEntry[];
  chartData: HoursWorkedChartData;
  attendanceSummary: UserAttendanceHours[];
}

export interface UserAttendanceHours {
  userId: number;
  userName: string;
  totalHours: number;
}

export interface HoursWorkedSummary {
  totalHours: number;
  totalEmployees: number;
  totalProjects: number;
  averageHoursPerEmployee: number;
}

export interface HoursWorkedEntry {
  userId: number;
  userName: string;
  userRole: string;
  isActive: boolean;
  projectId?: string;
  projectName?: string;
  periodLabel: string;
  periodStart: string;
  totalHours: number;
}

export interface HoursWorkedChartData {
  hoursByRole: RoleHours[];
  hoursOverTime: TimeSeriesPoint[];
  topEmployees: EmployeeHours[];
  topProjects: ProjectHours[];
}

export interface RoleHours {
  role: string;
  totalHours: number;
  employeeCount: number;
}

export interface TimeSeriesPoint {
  label: string;
  date: string;
  totalHours: number;
}

export interface EmployeeHours {
  userId: number;
  userName: string;
  role: string;
  totalHours: number;
}

export interface ProjectHours {
  projectId: string;
  projectName: string;
  totalHours: number;
  employeeCount: number;
}

// ==================== Overtime Report Types ====================

export type OvertimeStatusFilter = "All" | "Approved" | "Denied" | "Pending";

export interface OvertimeReportRequest {
  period: ReportPeriod;
  startDate: string;
  endDate: string;
  userId?: number;
  userIds?: number[];
  projectId?: string;
  projectIds?: string[];
  status?: OvertimeStatusFilter;
}

export interface OvertimeReportResponse {
  period: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: OvertimeReportSummary;
  entries: OvertimeReportEntry[];
  chartData: OvertimeReportChartData;
}

export interface OvertimeReportSummary {
  totalRequests: number;
  approvedRequests: number;
  deniedRequests: number;
  pendingRequests: number;
  totalEstimatedHours: number;
  totalApprovedHours: number;
  averageTurnaroundDays: number;
  approvalRate: number;
}

export interface OvertimeReportEntry {
  id: number;
  requesterId: number;
  requesterName: string;
  projectId: string;
  projectName: string;
  userReason: string;
  estimatedHours: number;
  actualHours?: number;
  hoursVariance?: number;
  pmName?: string;
  pmReason?: string;
  pmDecisionAt?: string;
  gmName?: string;
  gmReason?: string;
  gmDecisionAt?: string;
  requestedAt: string;
  status: string;
  turnaroundDays?: number;
  deniedBy?: string;
}

export interface OvertimeReportChartData {
  statusDistribution: StatusDistribution[];
  overtimeOverTime: OvertimeTimeSeriesPoint[];
  topRequesters: TopRequester[];
  topProjects: TopProjectOvertime[];
}

export interface StatusDistribution {
  status: string;
  count: number;
}

export interface OvertimeTimeSeriesPoint {
  label: string;
  date: string;
  requestCount: number;
  totalHours: number;
}

export interface TopRequester {
  userId: number;
  userName: string;
  totalOvertimeHours: number;
  requestCount: number;
}

export interface TopProjectOvertime {
  projectId: string;
  projectName: string;
  totalOvertimeHours: number;
  requestCount: number;
}

// ==================== Projects Report Types ====================

export type ProjectStatusFilter = "Active" | "Archived" | "All";

export interface ProjectsReportRequest {
  period: ReportPeriod;
  startDate: string;
  endDate: string;
  projectIds?: string[];
  status?: ProjectStatusFilter;
}

export interface ProjectsReportResponse {
  period: string;
  startDate: string;
  endDate: string;
  generatedAt: string;
  summary: ProjectsReportSummary;
  entries: ProjectsReportEntry[];
  chartData: ProjectsReportChartData;
}

export interface ProjectsReportSummary {
  totalProjects: number;
  activeProjects: number;
  totalTeamMembers: number;
  totalHoursWorked: number;
  totalOvertimeHours: number;
  averageHoursPerProject: number;
}

export interface ProjectsReportEntry {
  projectId: string;
  projectName: string;
  pmName?: string;
  isActive: boolean;
  totalHoursWorked: number;
  teamMemberCount: number;
  overtimeRequestCount: number;
  totalOvertimeHours: number;
  approvalRate: number;
  topContributors: ProjectContributor[];
}

export interface ProjectContributor {
  userName: string;
  hours: number;
}

export interface ProjectsReportChartData {
  hoursDistribution: ProjectHoursDistribution[];
  hoursOverTime: ProjectTimeSeries[];
  overtimeByProject: ProjectOvertimeDistribution[];
}

export interface ProjectHoursDistribution {
  projectId: string;
  projectName: string;
  totalHours: number;
  teamMemberCount: number;
}

export interface ProjectTimeSeries {
  label: string;
  date: string;
  totalHours: number;
  projectCount: number;
}

export interface ProjectOvertimeDistribution {
  projectId: string;
  projectName: string;
  totalOvertimeHours: number;
  requestCount: number;
}
