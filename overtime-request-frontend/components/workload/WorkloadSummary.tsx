"use client";

import { useTranslations } from "next-intl";
import { WorkloadResponse, getWorkloadStatus, WorkloadStatus } from "@/types/workload";

interface WorkloadSummaryProps {
  workload: WorkloadResponse;
}

/**
 * Get progress bar color based on utilization percentage
 */
function getProgressBarColor(percent: number): string {
  if (percent > 100) return "bg-error";
  if (percent >= 80) return "bg-primary";
  return "bg-success";
}

/**
 * Get status badge styling
 */
function getStatusBadgeClass(status: WorkloadStatus): string {
  switch (status) {
    case "underCapacity":
      return "badge-success";
    case "optimal":
      return "badge-primary";
    case "overloaded":
      return "badge-error";
  }
}

/**
 * Get status indicator color
 */
function getStatusIndicatorClass(status: WorkloadStatus): string {
  switch (status) {
    case "underCapacity":
      return "text-success";
    case "optimal":
      return "text-primary";
    case "overloaded":
      return "text-error";
  }
}

/**
 * Format date for display
 */
function formatDate(dateString: string): string {
  return new Date(dateString).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

/**
 * WorkloadSummary Component
 *
 * Displays workload metrics: distributed hours, capacity, utilization with progress bar
 */
export default function WorkloadSummary({ workload }: WorkloadSummaryProps) {
  const t = useTranslations("workload.summary");
  const status = getWorkloadStatus(workload.utilizationPercentage);

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-700 mb-3">{t("title")}</h3>
      <div className="bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300 p-6">
        {/* Period Info */}
        <div className="mb-6">
          <p className="text-sm text-gray-500">
            {t("period")}: {formatDate(workload.periodStart)} - {formatDate(workload.periodEnd)}{" "}
            <span className="font-medium">
              ({workload.workDaysInPeriod} {t("workDays")})
            </span>
          </p>
        </div>

        {/* Main Stats Grid */}
        <div className="grid grid-cols-3 gap-6 mb-6">
          <div>
            <p className="text-sm text-gray-500 mb-1">{t("distributedWorkload")}</p>
            <p className="text-3xl font-bold text-gray-900">
              {workload.distributedWorkloadHours.toFixed(1)}h
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">{t("expectedCapacity")}</p>
            <p className="text-3xl font-bold text-gray-600">
              {workload.expectedCapacityHours.toFixed(1)}h
            </p>
          </div>
          <div>
            <p className="text-sm text-gray-500 mb-1">{t("utilization")}</p>
            <p className={`text-3xl font-bold ${getStatusIndicatorClass(status)}`}>
              {workload.utilizationPercentage.toFixed(1)}%
            </p>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-4">
          <div className="flex justify-between text-sm text-gray-600 mb-2">
            <span className="font-medium">{t("utilization")}</span>
            <span className="font-semibold">{workload.utilizationPercentage.toFixed(1)}%</span>
          </div>
          <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden">
            <div
              className={`h-4 rounded-full transition-all duration-300 ${getProgressBarColor(
                workload.utilizationPercentage
              )}`}
              style={{ width: `${Math.min(100, workload.utilizationPercentage)}%` }}
            />
          </div>
        </div>

        {/* Status Indicator */}
        <div className="flex items-center gap-2">
          <span className={`inline-block w-3 h-3 rounded-full ${getStatusIndicatorClass(status)} bg-current`} />
          <span className={`font-medium ${getStatusIndicatorClass(status)}`}>
            {t(`status.${status}`)}
          </span>
        </div>
      </div>
    </div>
  );
}
