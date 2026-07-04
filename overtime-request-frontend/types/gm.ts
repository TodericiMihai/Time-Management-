import { EmployeeBreakdown, ProjectBreakdown } from "./pm";

export interface GMStatistics {
  totalEmployees: number;
  pendingApprovals: number;
  thisMonthTotalHours: number;
  activeProjects: number;
  employeeBreakdowns: EmployeeBreakdown[];
  projectBreakdowns: ProjectBreakdown[];
}
