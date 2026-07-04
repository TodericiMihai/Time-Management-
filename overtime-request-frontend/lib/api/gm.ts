import { apiClient } from "./client";
import { GMStatistics } from "@/types/gm";
import { EmployeeBreakdown, ProjectBreakdown } from "@/types/pm";
import { OvertimeRequest } from "@/types/overtime-request";

interface PagedResult<T> {
  data: T[];
  pagination: {
    currentPage: number;
    pageSize: number;
    totalCount: number;
    totalPages: number;
    hasNext: boolean;
    hasPrevious: boolean;
  };
}

interface PaginationParams {
  pageNumber?: number;
  pageSize?: number;
  status?: string;
  search?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
}

// Get GM statistics (company-wide)
export async function getGMStatistics(gmId: number): Promise<GMStatistics> {
  return apiClient.get<GMStatistics>(`/OvertimeRequests/gm/${gmId}/statistics`);
}

// Get pending approvals for GM
export async function getPendingGMApprovals(
  gmId: number,
  params?: PaginationParams
): Promise<PagedResult<OvertimeRequest>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("Page", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("PageSize", params.pageSize.toString());
  if (params?.status) queryParams.append("Status", params.status);
  if (params?.search) queryParams.append("Search", params.search);
  if (params?.sortBy) queryParams.append("SortBy", params.sortBy);
  if (params?.sortDirection) queryParams.append("SortDirection", params.sortDirection);

  const queryString = queryParams.toString();
  const endpoint = `/OvertimeRequests/pending-gm/${gmId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<OvertimeRequest>>(endpoint);
}

// Get GM history
export async function getGMHistory(
  gmId: number,
  params?: PaginationParams
): Promise<PagedResult<OvertimeRequest>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("Page", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("PageSize", params.pageSize.toString());
  if (params?.status) queryParams.append("Status", params.status);
  if (params?.search) queryParams.append("Search", params.search);
  if (params?.sortBy) queryParams.append("SortBy", params.sortBy);
  if (params?.sortDirection) queryParams.append("SortDirection", params.sortDirection);

  const queryString = queryParams.toString();
  const endpoint = `/OvertimeRequests/gm/${gmId}/history${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<OvertimeRequest>>(endpoint);
}

// Approve request as GM
export async function approveGMRequest(
  requestId: number,
  gmId: number,
  reason: string,
  actualHours?: number
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${requestId}/gm-approve?gmId=${gmId}`,
    {
      reason,
      actualHours,
    }
  );
}

// Deny request as GM
export async function denyGMRequest(
  requestId: number,
  gmId: number,
  reason: string
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${requestId}/gm-deny?gmId=${gmId}`,
    {
      reason,
    }
  );
}

// Get all employee breakdowns for GM (company-wide)
export async function getAllGMEmployeeBreakdowns(
  gmId: number,
  year?: number,
  month?: number
): Promise<EmployeeBreakdown[]> {
  const params = new URLSearchParams();
  if (year) params.append("year", year.toString());
  if (month) params.append("month", month.toString());

  const queryString = params.toString();
  const endpoint = `/OvertimeRequests/gm/${gmId}/employees${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<EmployeeBreakdown[]>(endpoint);
}

// Get all project breakdowns for GM (company-wide)
export async function getAllGMProjectBreakdowns(
  gmId: number
): Promise<ProjectBreakdown[]> {
  return apiClient.get<ProjectBreakdown[]>(`/OvertimeRequests/gm/${gmId}/projects`);
}
