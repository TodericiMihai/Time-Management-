"use client";

import { useState, useEffect, useCallback } from "react";
import { useTranslations } from "next-intl";
import { ChevronDown, ChevronRight, X, User as UserIcon } from "lucide-react";
import { User } from "@/lib/api/users";
import { getUserWorkload } from "@/lib/api/workload";
import {
  WorkloadResponse,
  getWorkloadStatus,
  WorkloadStatus,
} from "@/types/workload";
import WorkloadTasksOverview from "./WorkloadTasksOverview";
import WorkloadSummary from "./WorkloadSummary";
import WorkloadTasksTable from "./WorkloadTasksTable";

interface DateRange {
  start: string;
  end: string;
}

interface WorkloadBlockProps {
  user: User;
  dateRange: DateRange;
  currentUserId: number;
  defaultExpanded?: boolean;
  onRemove: () => void;
}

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

export default function WorkloadBlock({
  user,
  dateRange,
  currentUserId,
  defaultExpanded = false,
  onRemove,
}: WorkloadBlockProps) {
  const t = useTranslations("workload");
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [data, setData] = useState<WorkloadResponse | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchData = useCallback(async () => {
    try {
      setIsLoading(true);
      setError(null);
      const response = await getUserWorkload(
        user.id,
        dateRange.start,
        dateRange.end,
        currentUserId
      );
      setData(response);
    } catch (err) {
      console.error(`Failed to fetch workload for user ${user.id}:`, err);
      setError(t("errors.failedToLoad"));
      setData(null);
    } finally {
      setIsLoading(false);
    }
  }, [user.id, dateRange.start, dateRange.end, currentUserId, t]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const status = data ? getWorkloadStatus(data.utilizationPercentage) : null;

  return (
    <div className="bg-base-100 rounded-lg shadow-md overflow-hidden border border-base-300">
      <div className="flex items-center gap-3 p-4 border-b border-base-300">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors"
          aria-label={expanded ? t("collapse") : t("expand")}
        >
          {expanded ? (
            <ChevronDown className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          ) : (
            <ChevronRight className="w-5 h-5 text-gray-600 dark:text-gray-300" />
          )}
        </button>

        <div className="p-2 bg-primary/10 rounded-full">
          <UserIcon className="w-5 h-5 text-primary" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="font-semibold text-gray-900 dark:text-white truncate">
            {user.displayName}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
            {user.email}
          </div>
        </div>

        {isLoading && (
          <span className="loading loading-spinner loading-sm text-primary" />
        )}

        {status && data && !isLoading && (
          <div className="flex items-center gap-2 text-sm">
            <span className={`font-bold ${getStatusIndicatorClass(status)}`}>
              {data.utilizationPercentage.toFixed(1)}%
            </span>
            <span className={`hidden sm:inline ${getStatusIndicatorClass(status)}`}>
              · {t(`summary.status.${status}`)}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onRemove}
          className="p-1 rounded hover:bg-red-100 dark:hover:bg-red-900/30 text-gray-500 hover:text-red-600 dark:hover:text-red-400 transition-colors"
          aria-label={t("removeEmployee")}
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      {expanded && (
        <div className="p-6 space-y-6">
          {error && (
            <div className="alert alert-error">
              <span>{error}</span>
            </div>
          )}

          {isLoading && !data && (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-lg text-primary" />
            </div>
          )}

          {data && !error && (
            <>
              <WorkloadTasksOverview overview={data.taskOverview} />
              <WorkloadSummary workload={data} />
              {data.tasks.length > 0 ? (
                <WorkloadTasksTable tasks={data.tasks} />
              ) : (
                <div className="bg-base-200 rounded-lg p-8 text-center">
                  <p className="text-gray-600 dark:text-gray-400">
                    {t("emptyState.noTasks")}
                  </p>
                </div>
              )}
            </>
          )}
        </div>
      )}
    </div>
  );
}
