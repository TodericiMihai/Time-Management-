"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { gmReportsApi } from "@/lib/api/gm-reports";
import { projectsApi } from "@/lib/api/projects";
import { User } from "@/lib/api/users";
import {
  OvertimeReportRequest,
  OvertimeReportResponse,
  OvertimeStatusFilter,
  ReportPeriod,
} from "@/types/reports";
import { ProjectSummary } from "@/types/project";
import { OvertimeReportFilters } from "./OvertimeReportFilters";
import { OvertimeReportSummaryCards } from "./OvertimeReportSummaryCards";
import { OvertimeReportCharts } from "./OvertimeReportCharts";
import { OvertimeReportDataTable } from "./OvertimeReportDataTable";
import { ExportButtons } from "./ExportButtons";
import { ClipboardList, ChevronDown, ChevronRight, Table2, BarChart3 } from "lucide-react";

export function OvertimeReport() {
  const t = useTranslations("gm.reports.overtime");
  const tErrors = useTranslations("errors");

  // Filter state
  const [period, setPeriod] = useState<ReportPeriod>("month");
  const [startDate, setStartDate] = useState<string>(getToday());
  const [endDate, setEndDate] = useState<string>(getLastDayOfMonth());
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [selectedStatus, setSelectedStatus] =
    useState<OvertimeStatusFilter>("All");
  const [selectedProjectIds, setSelectedProjectIds] = useState<string[]>([]);

  // Data state
  const [report, setReport] = useState<OvertimeReportResponse | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Collapsible section state
  const [isDetailedDataOpen, setIsDetailedDataOpen] = useState(true);
  const [isStatisticsOpen, setIsStatisticsOpen] = useState(false);

  // Load users and projects on mount
  useEffect(() => {
    async function loadFilterData() {
      try {
        const [usersData, projectsData] = await Promise.all([
          gmReportsApi.getUsers(),
          projectsApi.getAllProjects(),
        ]);
        setUsers(usersData);
        setProjects(projectsData);
      } catch {
        // Filter data load failed silently — report generation will show the error
      }
    }
    loadFilterData();
  }, []);

  // Generate report on mount unless previously cleared
  useEffect(() => {
    if (sessionStorage.getItem("overtimeCleared") !== "true") {
      handleGenerateReport();
    }
  }, []);

  async function handleGenerateReport() {
    sessionStorage.removeItem("overtimeCleared");
    setIsLoading(true);
    setError(null);

    try {
      const request: OvertimeReportRequest = {
        period,
        startDate,
        endDate,
        userIds: selectedUserIds.length > 0 ? selectedUserIds : undefined,
        projectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
        status: selectedStatus,
      };

      const data = await gmReportsApi.getOvertimeReport(request);
      setReport(data);
    } catch {
      setError(tErrors("failedToLoad"));
    } finally {
      setIsLoading(false);
    }
  }

  function handleClearReport() {
    sessionStorage.setItem("overtimeCleared", "true");
    setPeriod("month");
    setStartDate(getToday());
    setEndDate(getLastDayOfMonth());
    setSelectedUserIds([]);
    setSelectedStatus("All");
    setSelectedProjectIds([]);
    setReport(null);
    setError(null);
  }

  async function handleExport(format: "excel" | "pdf") {
    setIsExporting(true);

    try {
      const request: OvertimeReportRequest = {
        period,
        startDate,
        endDate,
        userIds: selectedUserIds.length > 0 ? selectedUserIds : undefined,
        projectIds: selectedProjectIds.length > 0 ? selectedProjectIds : undefined,
        status: selectedStatus,
      };

      const blob =
        format === "excel"
          ? await gmReportsApi.exportOvertimeExcel(request)
          : await gmReportsApi.exportOvertimePdf(request);

      // Download file
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `OvertimeReport_${startDate}_${endDate}.${
        format === "excel" ? "xlsx" : "pdf"
      }`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch {
      setError(t("exportError", { format: format.toUpperCase() }));
    } finally {
      setIsExporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header with Export */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <ClipboardList className="w-6 h-6 text-primary" />
          <h2 className="text-xl font-semibold">{t("title")}</h2>
        </div>
        <ExportButtons onExport={handleExport} isExporting={isExporting} disabled={!report} />
      </div>

      {/* Filters */}
      <OvertimeReportFilters
        period={period}
        setPeriod={setPeriod}
        startDate={startDate}
        setStartDate={setStartDate}
        endDate={endDate}
        setEndDate={setEndDate}
        selectedUserIds={selectedUserIds}
        setSelectedUserIds={setSelectedUserIds}
        selectedStatus={selectedStatus}
        setSelectedStatus={setSelectedStatus}
        selectedProjectIds={selectedProjectIds}
        setSelectedProjectIds={setSelectedProjectIds}
        users={users}
        projects={projects}
        onGenerate={handleGenerateReport}
        onClear={handleClearReport}
        isLoading={isLoading}
      />

      {/* Error */}
      {error && (
        <div className="alert alert-error">
          <span>{error}</span>
        </div>
      )}

      {/* Loading */}
      {isLoading && (
        <div className="flex items-center justify-center py-12">
          <span className="loading loading-spinner loading-lg text-primary"></span>
        </div>
      )}

      {/* Report Content */}
      {report && !isLoading && (
        <>
          {/* Detailed Data Section (collapsible) */}
          <div className="border border-base-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setIsDetailedDataOpen(!isDetailedDataOpen)}
              className="w-full flex items-center gap-3 px-5 py-4 bg-base-200/50 hover:bg-base-200 transition-colors cursor-pointer"
            >
              {isDetailedDataOpen ? (
                <ChevronDown className="w-5 h-5 text-primary" />
              ) : (
                <ChevronRight className="w-5 h-5 text-primary" />
              )}
              <Table2 className="w-5 h-5 text-primary" />
              <span className="text-lg font-semibold">{t("detailedData")}</span>
            </button>
            {isDetailedDataOpen && (
              <div className="p-5 pt-2">
                <OvertimeReportDataTable entries={report.entries} />
              </div>
            )}
          </div>

          {/* Statistics Overview Section (collapsible) */}
          <div className="border border-base-300 rounded-lg overflow-hidden">
            <button
              onClick={() => setIsStatisticsOpen(!isStatisticsOpen)}
              className="w-full flex items-center gap-3 px-5 py-4 bg-base-200/50 hover:bg-base-200 transition-colors cursor-pointer"
            >
              {isStatisticsOpen ? (
                <ChevronDown className="w-5 h-5 text-primary" />
              ) : (
                <ChevronRight className="w-5 h-5 text-primary" />
              )}
              <BarChart3 className="w-5 h-5 text-primary" />
              <span className="text-lg font-semibold">{t("statisticsOverview")}</span>
            </button>
            {isStatisticsOpen && (
              <div className="p-5 space-y-6">
                <OvertimeReportSummaryCards summary={report.summary} />
                <OvertimeReportCharts chartData={report.chartData} />
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}

// Helper functions
function getToday(): string {
  return new Date().toISOString().split("T")[0];
}

function getLastDayOfMonth(): string {
  const date = new Date();
  return new Date(date.getFullYear(), date.getMonth() + 1, 0)
    .toISOString()
    .split("T")[0];
}
