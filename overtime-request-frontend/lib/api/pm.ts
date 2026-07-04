import { apiClient } from "./client";
import { PMStatistics, EmployeeBreakdown, ProjectBreakdown } from "@/types/pm";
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

// Get PM statistics
export async function getPMStatistics(pmId: number): Promise<PMStatistics> {
  return apiClient.get<PMStatistics>(`/OvertimeRequests/pm/${pmId}/statistics`);
}

// Get pending approvals for PM
export async function getPendingApprovals(
  pmId: number,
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
  const endpoint = `/OvertimeRequests/pending-pm/${pmId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<OvertimeRequest>>(endpoint);
}

// Get PM history
export async function getPMHistory(
  pmId: number,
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
  const endpoint = `/OvertimeRequests/pm/${pmId}/history${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<OvertimeRequest>>(endpoint);
}

// Approve request as PM
export async function approvePMRequest(
  requestId: number,
  pmId: number,
  reason: string,
  actualHours?: number
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${requestId}/pm-approve?pmId=${pmId}`,
    {
      reason,
      actualHours,
    }
  );
}

// Deny request as PM
export async function denyPMRequest(
  requestId: number,
  pmId: number,
  reason: string
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${requestId}/pm-deny?pmId=${pmId}`,
    {
      reason,
    }
  );
}

// Get all employee breakdowns for PM
export async function getAllPMEmployeeBreakdowns(
  pmId: number,
  year?: number,
  month?: number
): Promise<EmployeeBreakdown[]> {
  const params = new URLSearchParams();
  if (year) params.append("year", year.toString());
  if (month) params.append("month", month.toString());

  const queryString = params.toString();
  const endpoint = `/OvertimeRequests/pm/${pmId}/employees${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<EmployeeBreakdown[]>(endpoint);
}

// Get all project breakdowns for PM
export async function getAllPMProjectBreakdowns(
  pmId: number
): Promise<ProjectBreakdown[]> {
  return apiClient.get<ProjectBreakdown[]>(`/OvertimeRequests/pm/${pmId}/projects`);
}
