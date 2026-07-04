"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ReportPeriod } from "@/types/reports";
import { User } from "@/lib/api/users";
import { ProjectSummary } from "@/types/project";
import { Search, Filter, Users, FolderOpen, XCircle, LayoutGrid, User as UserIcon } from "lucide-react";
import { MultiSelectModal, MultiSelectItem } from "@/components/gm/reports/MultiSelectModal";
import QuickPeriodButtons from "@/components/common/QuickPeriodButtons";

export type GanttViewMode = "project" | "employee";

interface GanttFiltersProps {
  period: ReportPeriod;
  setPeriod: (period: ReportPeriod) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  selectedUserIds: number[];
  setSelectedUserIds: (ids: number[]) => void;
  selectedProjectIds: string[];
  setSelectedProjectIds: (ids: string[]) => void;
  viewMode: GanttViewMode;
  setViewMode: (mode: GanttViewMode) => void;
  users: User[];
  projects: ProjectSummary[];
  onGenerate: () => void;
  onClear: () => void;
  isLoading: boolean;
}

export function GanttFilters({
  period,
  setPeriod,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  selectedUserIds,
  setSelectedUserIds,
  selectedProjectIds,
  setSelectedProjectIds,
  viewMode,
  setViewMode,
  users,
  projects,
  onGenerate,
  onClear,
  isLoading,
}: GanttFiltersProps) {
  const t = useTranslations("gantt.filters");
  const tMulti = useTranslations("gm.reports.multiSelect");
  const tCommon = useTranslations("common");

  const [isEmployeeModalOpen, setIsEmployeeModalOpen] = useState(false);
  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  const periods: { value: ReportPeriod; label: string }[] = [
    { value: "day", label: t("daily") },
    { value: "week", label: t("weekly") },
    { value: "month", label: t("monthly") },
    { value: "year", label: t("yearly") },
  ];

  const employeeItems: MultiSelectItem[] = users.map((user) => ({
    id: user.id.toString(),
    label: user.displayName,
    subtitle: user.email,
  }));

  const projectItems: MultiSelectItem[] = projects.map((project) => ({
    id: project.projectCode,
    label: project.projectCode,
    subtitle: project.projectDescription,
  }));

  const employeeButtonLabel =
    selectedUserIds.length === 0
      ? tMulti("noneSelected")
      : tMulti("countSelected", { count: selectedUserIds.length });

  const projectButtonLabel =
    selectedProjectIds.length === 0
      ? tMulti("noneSelected")
      : tMulti("countSelected", { count: selectedProjectIds.length });

  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body">
        <div className="flex items-center gap-2 mb-4">
          <Filter className="w-5 h-5 text-primary" />
          <h3 className="font-medium">{tCommon("filter")}</h3>
        </div>

        <div className="mb-4">
          <QuickPeriodButtons
            startDate={startDate}
            endDate={endDate}
            setStartDate={setStartDate}
            setEndDate={setEndDate}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {/* Group By */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("groupBy")}</span>
            </label>
            <select
              className="select select-bordered select-sm"
              value={period}
              onChange={(e) => setPeriod(e.target.value as ReportPeriod)}
            >
              {periods.map((p) => (
                <option key={p.value} value={p.value}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          {/* Start Date */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("startDate")}</span>
            </label>
            <input
              type="date"
              className="input input-bordered input-sm"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
            />
          </div>

          {/* End Date */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("endDate")}</span>
            </label>
            <input
              type="date"
              className="input input-bordered input-sm"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
            />
          </div>

          {/* Employee - Multi-select button */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("employee")}</span>
            </label>
            <button
              className="btn btn-sm btn-outline justify-between font-normal"
              onClick={() => setIsEmployeeModalOpen(true)}
            >
              <Users className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{employeeButtonLabel}</span>
            </button>
          </div>

          {/* Project - Multi-select button */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("project")}</span>
            </label>
            <button
              className="btn btn-sm btn-outline justify-between font-normal"
              onClick={() => setIsProjectModalOpen(true)}
            >
              <FolderOpen className="w-4 h-4 flex-shrink-0" />
              <span className="truncate">{projectButtonLabel}</span>
            </button>
          </div>
        </div>

        {/* View Mode Toggle + Generate & Clear Buttons */}
        <div className="flex items-center justify-between mt-4">
          {/* View Toggle */}
          <div className="flex items-center bg-base-200 rounded-lg p-1 gap-0.5">
            <button
              className={`btn btn-sm gap-2 rounded-md border-0 ${
                viewMode === "project"
                  ? "bg-primary text-white hover:bg-primary/90 shadow-sm"
                  : "bg-transparent text-base-content/60 hover:text-base-content hover:bg-base-300"
              }`}
              onClick={() => setViewMode("project")}
            >
              <LayoutGrid className="w-4 h-4" />
              {t("viewProject")}
            </button>
            <button
              className={`btn btn-sm gap-2 rounded-md border-0 ${
                viewMode === "employee"
                  ? "bg-primary text-white hover:bg-primary/90 shadow-sm"
                  : "bg-transparent text-base-content/60 hover:text-base-content hover:bg-base-300"
              }`}
              onClick={() => setViewMode("employee")}
            >
              <UserIcon className="w-4 h-4" />
              {t("viewEmployee")}
            </button>
          </div>

          {/* Buttons */}
          <div className="flex gap-2">
            <button
              className="btn btn-primary"
              onClick={onGenerate}
              disabled={isLoading}
            >
              {isLoading ? (
                <span className="loading loading-spinner loading-sm"></span>
              ) : (
                <Search className="w-4 h-4" />
              )}
              {t("generate")}
            </button>
            <button
              className="btn btn-ghost"
              onClick={onClear}
              disabled={isLoading}
            >
              <XCircle className="w-4 h-4" />
              {t("clear")}
            </button>
          </div>
        </div>
      </div>

      {/* Employee Multi-Select Modal */}
      <MultiSelectModal
        title={t("employee")}
        items={employeeItems}
        selectedIds={selectedUserIds.map(String)}
        onApply={(ids) => setSelectedUserIds(ids.map(Number))}
        isOpen={isEmployeeModalOpen}
        onClose={() => setIsEmployeeModalOpen(false)}
      />

      {/* Project Multi-Select Modal */}
      <MultiSelectModal
        title={t("project")}
        items={projectItems}
        selectedIds={selectedProjectIds}
        onApply={setSelectedProjectIds}
        isOpen={isProjectModalOpen}
        onClose={() => setIsProjectModalOpen(false)}
      />
    </div>
  );
}
