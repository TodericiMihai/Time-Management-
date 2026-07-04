"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { BarChart3, AlertCircle } from "lucide-react";
import { useAuth } from "@/lib/auth/AuthContext";
import { ReportPeriod } from "@/types/reports";
import { TaskSummary } from "@/types/time-tracking";
import { User, getUsers } from "@/lib/api/users";
import { ProjectSummary } from "@/types/project";
import { gmReportsApi } from "@/lib/api/gm-reports";
import { projectsApi } from "@/lib/api/projects";
import { getAllTeamTasks, getTeamTasks } from "@/lib/api/time-tracking";
import { GanttFilters, GanttViewMode } from "./GanttFilters";
import GanttChart from "./GanttChart";
import GanttChartByEmployee from "./GanttChartByEmployee";

function formatLocalDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function getToday(): string {
  return formatLocalDate(new Date());
}

function getLastDayOfMonth(): string {
  const date = new Date();
  return formatLocalDate(new Date(date.getFullYear(), date.getMonth() + 1, 0));
}

interface GanttSectionProps {
  variant: "pm" | "gm";
}

export default function GanttSection({ variant }: GanttSectionProps) {
  const t = useTranslations("gantt");
  const { user } = useAuth();

  // Filter state
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [startDate, setStartDate] = useState<string>(getToday());
  const [endDate, setEndDate] = useState<string>(getLastDayOfMonth());
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);
  const [viewMode, setViewMode] = useState<GanttViewMode>("project");

  // Filter options
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);

  // Data state
  const [allTasks, setAllTasks] = useState<TaskSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerated, setIsGenerated] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isPM = variant === "pm";

  // Load filter options based on role
  useEffect(() => {
    async function loadFilterData() {
      try {
        const [usersData, projectsData] = await Promise.all([
          isPM ? getUsers() : gmReportsApi.getUsers(),
          isPM
            ? projectsApi.getActiveProjects()
            : projectsApi.getAllProjects(),
        ]);

        setUsers(usersData);
        setProjects(
          isPM
            ? projectsData.filter(
                (p: ProjectSummary) => p.projectManagerId === user?.id
              )
            : projectsData
        );
      } catch {
        setError(t("error"));
      }
    }
    loadFilterData();
  }, [isPM, user?.id]);

  // Filtered tasks shared by both views
  const filteredTasks = useMemo(() => {
    if (!isGenerated || allTasks.length === 0) return [];

    let filtered = allTasks;
    if (selectedProjectIds.length > 0) {
      filtered = filtered.filter((task) => selectedProjectIds.includes(task.projectId));
    }
    if (selectedUserIds.length > 0) {
      filtered = filtered.filter((task) => selectedUserIds.includes(task.userId));
    }

    const rangeStart = new Date(startDate);
    const rangeEnd = new Date(endDate);
    rangeStart.setHours(0, 0, 0, 0);
    rangeEnd.setHours(23, 59, 59, 999);

    return filtered.filter((task) => {
      const taskStart = new Date(task.startDate);
      const taskEnd = new Date(task.endDate);
      return taskStart <= rangeEnd && taskEnd >= rangeStart;
    });
  }, [allTasks, selectedProjectIds, selectedUserIds, startDate, endDate, isGenerated]);

  // Group filtered tasks by project (for project view)
  const projectGroups = useMemo(() => {
    if (filteredTasks.length === 0) return [];

    const map = new Map<string, { projectName: string; projectCode: string; tasks: TaskSummary[] }>();
    for (const task of filteredTasks) {
      if (!map.has(task.projectId)) {
        map.set(task.projectId, {
          projectName: task.projectName,
          projectCode: task.projectId,
          tasks: [],
        });
      }
      map.get(task.projectId)?.tasks.push(task);
    }

    return Array.from(map.values()).sort((a, b) =>
      a.projectCode.localeCompare(b.projectCode)
    );
  }, [filteredTasks]);

  async function handleGenerate() {
    if (startDate > endDate) {
      setError(t("invalidDates"));
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      // Fetch all tasks with large page size
      let tasks: TaskSummary[] = [];

      if (isPM && user?.id) {
        const result = await getTeamTasks(user.id, {
          pageSize: 1000,
          isArchived: false,
        });
        tasks = result.data;
      } else {
        const result = await getAllTeamTasks({
          pageSize: 1000,
          isArchived: false,
        });
        tasks = result.data;
      }

      setAllTasks(tasks);
      setIsGenerated(true);
    } catch {
      setError(t("error"));
    } finally {
      setIsLoading(false);
    }
  }

  function handleClear() {
    setPeriod("month");
    setStartDate(getToday());
    setEndDate(getLastDayOfMonth());
    setSelectedUserIds([]);
    setSelectedProjectIds([]);
    setViewMode("project");
    setAllTasks([]);
    setIsGenerated(false);
    setError(null);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <BarChart3 className="h-6 w-6 text-primary" />
        <h2 className="text-2xl font-bold">{t("title")}</h2>
      </div>

      <GanttFilters
        period={period}
        setPeriod={setPeriod}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        selectedUserIds={selectedUserIds}
        setSelectedUserIds={setSelectedUserIds}
        selectedProjectIds={selectedProjectIds}
        setSelectedProjectIds={setSelectedProjectIds}
        viewMode={viewMode}
        setViewMode={setViewMode}
        users={users}
        projects={projects}
        onGenerate={handleGenerate}
        onClear={handleClear}
        isLoading={isLoading}
      />

      {/* Error */}
      {error && (
        <div className="alert alert-error">
          <AlertCircle className="w-5 h-5" />
          <span>{error}</span>
        </div>
      )}

      {/* Gantt Charts */}
      {isGenerated && !error && filteredTasks.length > 0 && viewMode === "project" && (
        <div className="space-y-4">
          {projectGroups.map((group) => (
            <GanttChart
              key={group.projectCode}
              projectName={group.projectName}
              projectCode={group.projectCode}
              tasks={group.tasks}
              period={period}
              startDate={startDate}
              endDate={endDate}
            />
          ))}
        </div>
      )}

      {isGenerated && !error && filteredTasks.length > 0 && viewMode === "employee" && (
        <GanttChartByEmployee
          tasks={filteredTasks}
          period={period}
          startDate={startDate}
          endDate={endDate}
        />
      )}

      {/* No data message */}
      {isGenerated && !error && filteredTasks.length === 0 && !isLoading && (
        <div className="card bg-base-100 shadow-md">
          <div className="card-body items-center text-center py-12">
            <BarChart3 className="h-12 w-12 text-base-content/20 mb-3" />
            <h3 className="text-base font-semibold text-base-content/60">
              {t("noData")}
            </h3>
          </div>
        </div>
      )}
    </div>
  );
}
