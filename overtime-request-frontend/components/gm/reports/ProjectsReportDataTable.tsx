"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ProjectsReportEntry } from "@/types/reports";
import { ChevronUp, ChevronDown, Search, Eye, X } from "lucide-react";

interface ProjectsReportDataTableProps {
  entries: ProjectsReportEntry[];
}

type SortField =
  | "projectId"
  | "projectName"
  | "totalHoursWorked"
  | "teamMemberCount"
  | "overtimeRequestCount"
  | "totalOvertimeHours";
type SortDirection = "asc" | "desc";

export function ProjectsReportDataTable({
  entries,
}: ProjectsReportDataTableProps) {
  const t = useTranslations("gm.reports.projects");
  const tCommon = useTranslations("common");

  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("totalHoursWorked");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEntry, setSelectedEntry] =
    useState<ProjectsReportEntry | null>(null);
  const pageSize = 15;

  // Filter entries
  const filteredEntries = entries.filter(
    (entry) =>
      entry.projectId.toLowerCase().includes(search.toLowerCase()) ||
      entry.projectName.toLowerCase().includes(search.toLowerCase()) ||
      (entry.pmName ?? "").toLowerCase().includes(search.toLowerCase())
  );

  // Sort entries
  const sortedEntries = [...filteredEntries].sort((a, b) => {
    const aVal = a[sortField] ?? "";
    const bVal = b[sortField] ?? "";

    if (
      typeof aVal === "number" &&
      typeof bVal === "number"
    ) {
      return sortDirection === "asc" ? aVal - bVal : bVal - aVal;
    }

    return sortDirection === "asc"
      ? String(aVal).localeCompare(String(bVal))
      : String(bVal).localeCompare(String(aVal));
  });

  // Paginate
  const totalPages = Math.ceil(sortedEntries.length / pageSize);
  const paginatedEntries = sortedEntries.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  function handleSort(field: SortField) {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("asc");
    }
  }

  function SortIcon({ field }: { field: SortField }) {
    if (sortField !== field) return null;
    return sortDirection === "asc" ? (
      <ChevronUp className="w-4 h-4 inline" />
    ) : (
      <ChevronDown className="w-4 h-4 inline" />
    );
  }

  return (
    <div className="card bg-base-100 shadow-md">
      <div className="card-body">
        <div className="flex items-center justify-between mb-4">
          <h3 className="card-title text-base">{t("detailedData")}</h3>
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder={tCommon("search")}
              className="input input-bordered input-sm pl-9"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setCurrentPage(1);
              }}
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="table table-zebra">
            <thead>
              <tr>
                <th
                  className="cursor-pointer hover:bg-base-200"
                  onClick={() => handleSort("projectId")}
                >
                  {t("project")} <SortIcon field="projectId" />
                </th>
                <th>{t("pm")}</th>
                <th>{t("status")}</th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("teamMemberCount")}
                >
                  {t("teamMembers")} <SortIcon field="teamMemberCount" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("totalHoursWorked")}
                >
                  {t("hoursWorked")} <SortIcon field="totalHoursWorked" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("overtimeRequestCount")}
                >
                  {t("otRequests")} <SortIcon field="overtimeRequestCount" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("totalOvertimeHours")}
                >
                  {t("otHours")} <SortIcon field="totalOvertimeHours" />
                </th>
                <th className="text-center">{tCommon("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEntries.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-8 text-gray-500">
                    {t("noData")}
                  </td>
                </tr>
              ) : (
                paginatedEntries.map((entry) => (
                  <tr key={entry.projectId}>
                    <td>
                      <div className="font-medium">{entry.projectId}</div>
                      {entry.projectName &&
                        entry.projectName !== entry.projectId && (
                          <div className="text-xs text-base-content/50">
                            {entry.projectName}
                          </div>
                        )}
                    </td>
                    <td>{entry.pmName ?? "-"}</td>
                    <td>
                      <span
                        className={`badge ${
                          entry.isActive ? "badge-success" : "badge-ghost"
                        }`}
                      >
                        {entry.isActive ? t("statusActive") : t("statusArchived")}
                      </span>
                    </td>
                    <td className="text-right font-mono">
                      {entry.teamMemberCount}
                    </td>
                    <td className="text-right font-mono">
                      {entry.totalHoursWorked.toFixed(2)}
                    </td>
                    <td className="text-right font-mono">
                      {entry.overtimeRequestCount}
                    </td>
                    <td className="text-right font-mono">
                      {entry.totalOvertimeHours.toFixed(2)}
                    </td>
                    <td className="text-center">
                      <button
                        className="btn btn-xs btn-outline btn-primary"
                        onClick={() => setSelectedEntry(entry)}
                      >
                        <Eye className="w-3.5 h-3.5" />
                        {t("more")}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between mt-4">
            <span className="text-sm text-gray-500">
              {t("showing", {
                from: (currentPage - 1) * pageSize + 1,
                to: Math.min(currentPage * pageSize, sortedEntries.length),
                total: sortedEntries.length,
              })}
            </span>
            <div className="join">
              <button
                className="join-item btn btn-sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                &laquo;
              </button>
              {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                let page: number;
                if (totalPages <= 5) {
                  page = i + 1;
                } else if (currentPage <= 3) {
                  page = i + 1;
                } else if (currentPage >= totalPages - 2) {
                  page = totalPages - 4 + i;
                } else {
                  page = currentPage - 2 + i;
                }
                return (
                  <button
                    key={page}
                    className={`join-item btn btn-sm ${
                      currentPage === page ? "btn-active" : ""
                    }`}
                    onClick={() => setCurrentPage(page)}
                  >
                    {page}
                  </button>
                );
              })}
              <button
                className="join-item btn btn-sm"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage(currentPage + 1)}
              >
                &raquo;
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Project Detail Modal */}
      {selectedEntry && (
        <div
          className="modal modal-open"
          onClick={() => setSelectedEntry(null)}
        >
          <div
            className="modal-box max-w-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg">{t("projectDetails")}</h3>
                <span
                  className={`badge ${
                    selectedEntry.isActive ? "badge-success" : "badge-ghost"
                  } mt-1`}
                >
                  {selectedEntry.isActive ? t("statusActive") : t("statusArchived")}
                </span>
              </div>
              <button
                className="btn btn-sm btn-ghost btn-circle"
                onClick={() => setSelectedEntry(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Project Info */}
            <div className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("projectCode")}
                  </div>
                  <div className="font-medium">{selectedEntry.projectId}</div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("projectName")}
                  </div>
                  <div className="font-medium">{selectedEntry.projectName}</div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">{t("pm")}</div>
                  <div className="font-medium">
                    {selectedEntry.pmName ?? "-"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("approvalRate")}
                  </div>
                  <div className="font-medium">
                    {selectedEntry.approvalRate.toFixed(1)}%
                  </div>
                </div>
              </div>

              {/* Metrics */}
              <div className="grid grid-cols-4 gap-4">
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("hoursWorked")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.totalHoursWorked.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("teamMembers")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.teamMemberCount}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("otRequests")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.overtimeRequestCount}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("otHours")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.totalOvertimeHours.toFixed(2)}
                  </div>
                </div>
              </div>

              {/* Top Contributors */}
              {selectedEntry.topContributors.length > 0 && (
                <>
                  <div className="divider my-2" />
                  <div>
                    <h4 className="font-semibold text-sm mb-2">
                      {t("topContributors")}
                    </h4>
                    <div className="overflow-x-auto">
                      <table className="table table-sm">
                        <thead>
                          <tr>
                            <th>{t("employee")}</th>
                            <th className="text-right">{t("hours")}</th>
                          </tr>
                        </thead>
                        <tbody>
                          {selectedEntry.topContributors.map(
                            (contributor, index) => (
                              <tr key={index}>
                                <td>{contributor.userName}</td>
                                <td className="text-right font-mono">
                                  {contributor.hours.toFixed(2)}
                                </td>
                              </tr>
                            )
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </>
              )}
            </div>

            {/* Close */}
            <div className="modal-action">
              <button
                className="btn btn-sm"
                onClick={() => setSelectedEntry(null)}
              >
                {t("close")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
