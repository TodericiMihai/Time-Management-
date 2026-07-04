import { apiClient } from "./client";
import {
  OvertimeRequest,
  CreateOvertimeRequest,
  EmployeeStats,
} from "@/types/overtime-request";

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

// Get all overtime requests for a specific requester
export async function getOvertimeRequestsByRequester(
  requesterId: number,
  params?: PaginationParams
): Promise<PagedResult<OvertimeRequest>> {
  const queryParams = new URLSearchParams();

  if (params?.pageNumber) queryParams.append("Page", params.pageNumber.toString());
  if (params?.pageSize) queryParams.append("PageSize", params.pageSize.toString());
  if (params?.status) queryParams.append("Status", params.status);
  if (params?.search) queryParams.append("Search", params.search);
  if (params?.sortBy) queryParams.append("SortBy", params.sortBy);
  if (params?.sortDirection) queryParams.append("SortOrder", params.sortDirection);

  const queryString = queryParams.toString();
  const endpoint = `/OvertimeRequests/requester/${requesterId}${queryString ? `?${queryString}` : ""}`;

  return apiClient.get<PagedResult<OvertimeRequest>>(endpoint);
}

// Get a single overtime request by ID
export async function getOvertimeRequestById(
  id: number
): Promise<OvertimeRequest> {
  return apiClient.get<OvertimeRequest>(`/OvertimeRequests/${id}`);
}

// Create a new overtime request
export async function createOvertimeRequest(
  data: CreateOvertimeRequest
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>("/OvertimeRequests", data);
}

// Update an existing overtime request
export async function updateOvertimeRequest(
  id: number,
  data: Partial<CreateOvertimeRequest> & { bypassPM?: boolean }
): Promise<OvertimeRequest> {
  return apiClient.put<OvertimeRequest>(`/OvertimeRequests/${id}`, data);
}

// Delete an overtime request
export async function deleteOvertimeRequest(id: number): Promise<void> {
  return apiClient.delete<void>(`/OvertimeRequests/${id}`);
}

// Submit a draft request for approval
export async function submitOvertimeRequest(
  id: number,
  bypassPM: boolean = false
): Promise<OvertimeRequest> {
  const queryParams = bypassPM ? "?bypassPM=true" : "";
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${id}/submit${queryParams}`,
    {}
  );
}

// Cancel a pending request
export async function cancelOvertimeRequest(
  id: number
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${id}/cancel`,
    {}
  );
}

// Reopen a cancelled request as Draft
export async function reopenOvertimeRequest(
  id: number
): Promise<OvertimeRequest> {
  return apiClient.post<OvertimeRequest>(
    `/OvertimeRequests/${id}/reopen`,
    {}
  );
}

// Get aggregated statistics for an employee's overtime requests
export async function getEmployeeStatistics(
  requesterId: number
): Promise<EmployeeStats> {
  return apiClient.get<EmployeeStats>(`/OvertimeRequests/requester/${requesterId}/statistics`);
}
