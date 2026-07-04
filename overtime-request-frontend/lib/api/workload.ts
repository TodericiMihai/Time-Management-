import { apiClient } from "./client";
import { WorkloadResponse } from "@/types/workload";

// ============================================================================
// WORKLOAD API
// ============================================================================

/**
 * Get workload for a specific user over a given period
 *
 * PM/GM/Admin can view any user's workload.
 * Regular employees can only view their own workload.
 *
 * The workload is calculated by distributing task estimated hours proportionally
 * across the task duration and summing the overlap with the selected period.
 *
 * @param userId The target user's ID
 * @param startDate Period start date (YYYY-MM-DD format)
 * @param endDate Period end date (YYYY-MM-DD format)
 * @param requestingUserId The ID of the user making the request
 * @returns Workload data including distributed hours and task breakdown
 */
export async function getUserWorkload(
  userId: number,
  startDate: string,
  endDate: string,
  requestingUserId: number
): Promise<WorkloadResponse> {
  const queryParams = new URLSearchParams({
    startDate,
    endDate,
  });

  return apiClient.get<WorkloadResponse>(
    `/workload/user/${userId}?${queryParams.toString()}`,
    {
      headers: {
        "X-User-Id": requestingUserId.toString(),
      },
    }
  );
}
