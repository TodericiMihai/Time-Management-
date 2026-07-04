// Workload Type Definitions

import { TaskStatus, TaskPriority } from "./time-tracking";

/**
 * Overview of active tasks by priority for the workload view
 */
export interface WorkloadTaskOverview {
  /** Total number of active tasks overlapping with the period */
  totalActiveTasks: number;
  /** Number of critical priority tasks */
  criticalCount: number;
  /** Number of high priority tasks */
  highCount: number;
  /** Number of medium priority tasks */
  mediumCount: number;
  /** Number of low priority tasks */
  lowCount: number;
}

/**
 * Task information for workload calculation with distributed hours
 */
export interface WorkloadTask {
  /** Task ID */
  id: number;
  /** Task name */
  taskName: string;
  /** Project ID */
  projectId: string;
  /** Project name */
  projectName: string;
  /** Current workflow status of the task */
  status: TaskStatus;
  /** Human-readable status display */
  statusDisplay: string;
  /** Priority level of the task */
  priority: TaskPriority;
  /** Human-readable priority display */
  priorityDisplay: string;
  /** Task start date (ISO string) */
  startDate: string;
  /** Task end date (ISO string) */
  endDate: string;
  /** Total estimated hours for the task */
  estimatedHours: number;
  /** Distributed hours that fall within the selected period */
  distributedHoursInPeriod: number;
  /** Number of days the task overlaps with the selected period */
  overlapDays: number;
}

/**
 * Response containing workload information for a user over a specified period
 */
export interface WorkloadResponse {
  /** The user ID for whom the workload was calculated */
  userId: number;
  /** The user's full name */
  userName: string;
  /** Start date of the selected period (ISO string) */
  periodStart: string;
  /** End date of the selected period (ISO string) */
  periodEnd: string;
  /** Number of work days (Mon-Fri) in the selected period */
  workDaysInPeriod: number;
  /** Expected capacity hours (WorkDaysInPeriod * 8 hours) */
  expectedCapacityHours: number;
  /** Total distributed workload hours calculated from overlapping tasks */
  distributedWorkloadHours: number;
  /** Utilization percentage ((DistributedWorkloadHours / ExpectedCapacityHours) * 100) */
  utilizationPercentage: number;
  /** Overview of active tasks by priority */
  taskOverview: WorkloadTaskOverview;
  /** List of tasks that overlap with the selected period */
  tasks: WorkloadTask[];
}

/**
 * Workload status based on utilization percentage
 */
export type WorkloadStatus = "underCapacity" | "optimal" | "overloaded";

/**
 * Get workload status based on utilization percentage
 * - Under capacity: < 80%
 * - Optimal: 80-100%
 * - Overloaded: > 100%
 */
export function getWorkloadStatus(utilizationPercentage: number): WorkloadStatus {
  if (utilizationPercentage < 80) {
    return "underCapacity";
  } else if (utilizationPercentage <= 100) {
    return "optimal";
  } else {
    return "overloaded";
  }
}
