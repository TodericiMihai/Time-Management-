import { User } from "./auth";

export type RequestStatus =
  | "Draft"
  | "PendingPM"
  | "ApprovedPM"
  | "DeniedPM"
  | "PendingGM"
  | "ApprovedGM"
  | "DeniedGM"
  | "Cancelled";

export interface OvertimeRequest {
  id: number;
  requester: User;
  projectId: string;
  projectName: string;
  userReason: string;
  estimatedHours: number;
  actualHours: number | null;
  pm: User | null;
  gm: User | null;
  requestedAt: string;
  pmDecisionAt: string | null;
  gmDecisionAt: string | null;
  pmReason: string | null;
  gmReason: string | null;
  status: RequestStatus;
  version: number;
  lastUpdatedAt: string;
}

export interface CreateOvertimeRequest {
  requesterId: number;
  projectId: string;
  projectName: string;
  userReason: string;
  estimatedHours: number;
  actualHours?: number;
  gmId?: number;
}

export interface EmployeeStats {
  totalRequests: number;
  approved: number;
  pending: number;
  denied: number;
  drafts: number;
  totalEstimatedHours: number;
  totalActualHours: number;
}
