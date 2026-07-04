import { apiClient } from "./client";
import {
  HoursWorkedReportRequest,
  HoursWorkedReportResponse,
  OvertimeReportRequest,
  OvertimeReportResponse,
  ProjectsReportRequest,
  ProjectsReportResponse,
} from "@/types/reports";
import { User } from "./users";

const BASE_URL = "/gm/reports";

/**
 * API client for GM Reports
 * Provides methods for generating and exporting hours worked reports
 */
export const gmReportsApi = {
  /**
   * Get all users for report filtering (GM/Admin only)
   */
  async getUsers(): Promise<User[]> {
    return apiClient.get<User[]>(`${BASE_URL}/users`);
  },

  /**
   * Get hours worked report with filters
   */
  async getHoursWorkedReport(
    request: HoursWorkedReportRequest
  ): Promise<HoursWorkedReportResponse> {
    const params = buildHoursWorkedParams(request);
    return apiClient.get<HoursWorkedReportResponse>(
      `${BASE_URL}/hours-worked?${params.toString()}`
    );
  },

  /**
   * Export hours worked report to Excel
   */
  async exportHoursWorkedExcel(
    request: HoursWorkedReportRequest
  ): Promise<Blob> {
    const params = buildHoursWorkedParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/hours-worked/export/excel?${params.toString()}`
    );
  },

  /**
   * Export hours worked report to PDF
   */
  async exportHoursWorkedPdf(request: HoursWorkedReportRequest): Promise<Blob> {
    const params = buildHoursWorkedParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/hours-worked/export/pdf?${params.toString()}`
    );
  },

  // ==================== Overtime Report ====================

  async getOvertimeReport(
    request: OvertimeReportRequest
  ): Promise<OvertimeReportResponse> {
    const params = buildOvertimeParams(request);
    return apiClient.get<OvertimeReportResponse>(
      `${BASE_URL}/overtime?${params.toString()}`
    );
  },

  async exportOvertimeExcel(request: OvertimeReportRequest): Promise<Blob> {
    const params = buildOvertimeParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/overtime/export/excel?${params.toString()}`
    );
  },

  async exportOvertimePdf(request: OvertimeReportRequest): Promise<Blob> {
    const params = buildOvertimeParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/overtime/export/pdf?${params.toString()}`
    );
  },

  // ==================== Projects Report ====================

  async getProjectsReport(
    request: ProjectsReportRequest
  ): Promise<ProjectsReportResponse> {
    const params = buildProjectsParams(request);
    return apiClient.get<ProjectsReportResponse>(
      `${BASE_URL}/projects?${params.toString()}`
    );
  },

  async exportProjectsExcel(request: ProjectsReportRequest): Promise<Blob> {
    const params = buildProjectsParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/projects/export/excel?${params.toString()}`
    );
  },

  async exportProjectsPdf(request: ProjectsReportRequest): Promise<Blob> {
    const params = buildProjectsParams(request);
    return apiClient.getBlob(
      `${BASE_URL}/projects/export/pdf?${params.toString()}`
    );
  },
};

function buildHoursWorkedParams(request: HoursWorkedReportRequest): URLSearchParams {
  const params = new URLSearchParams({
    period: request.period,
    startDate: request.startDate,
    endDate: request.endDate,
  });

  if (request.userIds && request.userIds.length > 0) {
    request.userIds.forEach((id) => params.append("userIds", id.toString()));
  } else if (request.userId) {
    params.append("userId", request.userId.toString());
  }

  if (request.role && request.role !== "All")
    params.append("role", request.role);

  if (request.projectIds && request.projectIds.length > 0) {
    request.projectIds.forEach((id) => params.append("projectIds", id));
  } else if (request.projectId) {
    params.append("projectId", request.projectId);
  }

  return params;
}

function buildOvertimeParams(request: OvertimeReportRequest): URLSearchParams {
  const params = new URLSearchParams({
    period: request.period,
    startDate: request.startDate,
    endDate: request.endDate,
  });

  if (request.userIds && request.userIds.length > 0) {
    request.userIds.forEach((id) => params.append("userIds", id.toString()));
  } else if (request.userId) {
    params.append("userId", request.userId.toString());
  }

  if (request.projectIds && request.projectIds.length > 0) {
    request.projectIds.forEach((id) => params.append("projectIds", id));
  } else if (request.projectId) {
    params.append("projectId", request.projectId);
  }

  if (request.status && request.status !== "All")
    params.append("status", request.status);

  return params;
}

function buildProjectsParams(request: ProjectsReportRequest): URLSearchParams {
  const params = new URLSearchParams({
    period: request.period,
    startDate: request.startDate,
    endDate: request.endDate,
  });

  if (request.projectIds && request.projectIds.length > 0) {
    request.projectIds.forEach((id) => params.append("projectIds", id));
  }

  if (request.status && request.status !== "All")
    params.append("status", request.status);

  return params;
}
