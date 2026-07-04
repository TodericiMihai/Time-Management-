"use client";

import { useTranslations } from "next-intl";
import { WorkloadTaskOverview } from "@/types/workload";

interface WorkloadTasksOverviewProps {
  overview: WorkloadTaskOverview;
}

/**
 * WorkloadTasksOverview Component
 *
 * Displays stat cards for active tasks broken down by priority
 */
export default function WorkloadTasksOverview({ overview }: WorkloadTasksOverviewProps) {
  const t = useTranslations("workload.tasksOverview");

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-700 mb-3">{t("title")}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Active Tasks */}
        <div className="stat bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300">
          <div className="stat-figure text-primary">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
              />
            </svg>
          </div>
          <div className="stat-title">{t("activeTasks")}</div>
          <div className="stat-value text-primary">{overview.totalActiveTasks}</div>
          <div className="stat-desc">{t("overlapping")}</div>
        </div>

        {/* Critical Priority */}
        <div className="stat bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300">
          <div className="stat-figure text-error">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <div className="stat-title">{t("critical")}</div>
          <div className="stat-value text-error">{overview.criticalCount}</div>
          <div className="stat-desc">{t("priority")}</div>
        </div>

        {/* High Priority */}
        <div className="stat bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300">
          <div className="stat-figure text-warning">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="stat-title">{t("high")}</div>
          <div className="stat-value text-warning">{overview.highCount}</div>
          <div className="stat-desc">{t("priority")}</div>
        </div>

        {/* Medium + Low Priority */}
        <div className="stat bg-base-100 dark:bg-gray-700 rounded-lg shadow-md dark:border dark:border-base-300">
          <div className="stat-figure text-info">
            <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
          </div>
          <div className="stat-title">{t("mediumLow")}</div>
          <div className="stat-value text-info">{overview.mediumCount + overview.lowCount}</div>
          <div className="stat-desc">{t("priority")}</div>
        </div>
      </div>
    </div>
  );
}
