"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ReportPeriod, ProjectStatusFilter } from "@/types/reports";
import { ProjectSummary } from "@/types/project";
import { Search, Filter, FolderOpen, XCircle } from "lucide-react";
import { MultiSelectModal, MultiSelectItem } from "./MultiSelectModal";
import QuickPeriodButtons from "@/components/common/QuickPeriodButtons";

interface ProjectsReportFiltersProps {
  period: ReportPeriod;
  setPeriod: (period: ReportPeriod) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  selectedStatus: ProjectStatusFilter;
  setSelectedStatus: (status: ProjectStatusFilter) => void;
  selectedProjectIds: string[];
  setSelectedProjectIds: (ids: string[]) => void;
  projects: ProjectSummary[];
  onGenerate: () => void;
  onClear: () => void;
  isLoading: boolean;
}

export function ProjectsReportFilters({
  period,
  setPeriod,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  selectedStatus,
  setSelectedStatus,
  selectedProjectIds,
  setSelectedProjectIds,
  projects,
  onGenerate,
  onClear,
  isLoading,
}: ProjectsReportFiltersProps) {
  const t = useTranslations("gm.reports.projects");
  const tMulti = useTranslations("gm.reports.multiSelect");
  const tCommon = useTranslations("common");

  const [isProjectModalOpen, setIsProjectModalOpen] = useState(false);

  const periods: { value: ReportPeriod; label: string }[] = [
    { value: "day", label: t("daily") },
    { value: "week", label: t("weekly") },
    { value: "month", label: t("monthly") },
    { value: "year", label: t("yearly") },
  ];

  const statuses: { value: ProjectStatusFilter; label: string }[] = [
    { value: "All", label: t("allStatuses") },
    { value: "Active", label: t("statusActive") },
    { value: "Archived", label: t("statusArchived") },
  ];

  const projectItems: MultiSelectItem[] = projects.map((project) => ({
    id: project.projectCode,
    label: project.projectCode,
    subtitle: project.projectDescription,
  }));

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
          {/* Period */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("period")}</span>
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

          {/* Status */}
          <div className="form-control">
            <label className="label">
              <span className="label-text">{t("status")}</span>
            </label>
            <select
              className="select select-bordered select-sm"
              value={selectedStatus}
              onChange={(e) =>
                setSelectedStatus(e.target.value as ProjectStatusFilter)
              }
            >
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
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

        {/* Generate & Clear Buttons */}
        <div className="flex justify-end gap-2 mt-4">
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
            {t("clearReport")}
          </button>
        </div>
      </div>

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
