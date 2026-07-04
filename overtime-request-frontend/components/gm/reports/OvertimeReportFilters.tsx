"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ReportPeriod, OvertimeStatusFilter } from "@/types/reports";
import { User } from "@/lib/api/users";
import { ProjectSummary } from "@/types/project";
import { Search, Filter, Users, FolderOpen, XCircle } from "lucide-react";
import { MultiSelectModal, MultiSelectItem } from "./MultiSelectModal";
import QuickPeriodButtons from "@/components/common/QuickPeriodButtons";

interface OvertimeReportFiltersProps {
  period: ReportPeriod;
  setPeriod: (period: ReportPeriod) => void;
  startDate: string;
  setStartDate: (date: string) => void;
  endDate: string;
  setEndDate: (date: string) => void;
  selectedUserIds: number[];
  setSelectedUserIds: (ids: number[]) => void;
  selectedStatus: OvertimeStatusFilter;
  setSelectedStatus: (status: OvertimeStatusFilter) => void;
  selectedProjectIds: string[];
  setSelectedProjectIds: (ids: string[]) => void;
  users: User[];
  projects: ProjectSummary[];
  onGenerate: () => void;
  onClear: () => void;
  isLoading: boolean;
}

export function OvertimeReportFilters({
  period,
  setPeriod,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  selectedUserIds,
  setSelectedUserIds,
  selectedStatus,
  setSelectedStatus,
  selectedProjectIds,
  setSelectedProjectIds,
  users,
  projects,
  onGenerate,
  onClear,
  isLoading,
}: OvertimeReportFiltersProps) {
  const t = useTranslations("gm.reports.overtime");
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

  const statuses: { value: OvertimeStatusFilter; label: string }[] = [
    { value: "All", label: t("allStatuses") },
    { value: "Approved", label: t("statusApproved") },
    { value: "Denied", label: t("statusDenied") },
    { value: "Pending", label: t("statusPending") },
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

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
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
                setSelectedStatus(e.target.value as OvertimeStatusFilter)
              }
            >
              {statuses.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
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
