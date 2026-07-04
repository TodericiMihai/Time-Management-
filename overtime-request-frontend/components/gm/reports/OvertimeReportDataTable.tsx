"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { OvertimeReportEntry } from "@/types/reports";
import { ChevronUp, ChevronDown, Search, Eye, X } from "lucide-react";

interface OvertimeReportDataTableProps {
  entries: OvertimeReportEntry[];
}

type SortField =
  | "requesterName"
  | "projectName"
  | "status"
  | "estimatedHours"
  | "requestedAt";
type SortDirection = "asc" | "desc";

const STATUS_BADGE: Record<string, string> = {
  ApprovedGM: "badge-success",
  DeniedPM: "badge-error",
  DeniedGM: "badge-error",
  PendingPM: "badge-warning",
  PendingGM: "badge-warning",
  ApprovedPM: "badge-warning",
};

export function OvertimeReportDataTable({
  entries,
}: OvertimeReportDataTableProps) {
  const t = useTranslations("gm.reports.overtime");

  const STATUS_LABELS: Record<string, string> = {
    ApprovedGM: t("chartStatusApprovedGM"),
    DeniedPM: t("chartStatusDeniedPM"),
    DeniedGM: t("chartStatusDeniedGM"),
    PendingPM: t("chartStatusPendingPM"),
    PendingGM: t("chartStatusPendingGM"),
    ApprovedPM: t("chartStatusApprovedPM"),
  };
  const tCommon = useTranslations("common");

  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("requestedAt");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedEntry, setSelectedEntry] =
    useState<OvertimeReportEntry | null>(null);
  const pageSize = 15;

  // Filter entries
  const filteredEntries = entries.filter(
    (entry) =>
      entry.requesterName.toLowerCase().includes(search.toLowerCase()) ||
      entry.projectName.toLowerCase().includes(search.toLowerCase()) ||
      (STATUS_LABELS[entry.status] ?? entry.status)
        .toLowerCase()
        .includes(search.toLowerCase())
  );

  // Sort entries
  const sortedEntries = [...filteredEntries].sort((a, b) => {
    const aVal = a[sortField] ?? "";
    const bVal = b[sortField] ?? "";

    if (sortField === "estimatedHours") {
      const aNum = Number(aVal) || 0;
      const bNum = Number(bVal) || 0;
      return sortDirection === "asc" ? aNum - bNum : bNum - aNum;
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
                  onClick={() => handleSort("requesterName")}
                >
                  {t("employee")} <SortIcon field="requesterName" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200"
                  onClick={() => handleSort("projectName")}
                >
                  {t("project")} <SortIcon field="projectName" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200"
                  onClick={() => handleSort("status")}
                >
                  {t("status")} <SortIcon field="status" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("estimatedHours")}
                >
                  {t("estimatedHours")} <SortIcon field="estimatedHours" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200"
                  onClick={() => handleSort("requestedAt")}
                >
                  {t("requestedAt")} <SortIcon field="requestedAt" />
                </th>
                <th className="text-center">{tCommon("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedEntries.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-8 text-gray-500">
                    {t("noData")}
                  </td>
                </tr>
              ) : (
                paginatedEntries.map((entry) => (
                  <tr key={entry.id}>
                    <td>{entry.requesterName}</td>
                    <td>
                      <div className="font-medium">{entry.projectId}</div>
                      {entry.projectName &&
                        entry.projectName !== entry.projectId && (
                          <div className="text-xs text-base-content/50">
                            {entry.projectName}
                          </div>
                        )}
                    </td>
                    <td>
                      <span
                        className={`badge ${STATUS_BADGE[entry.status] ?? "badge-ghost"}`}
                      >
                        {STATUS_LABELS[entry.status] ?? entry.status}
                      </span>
                    </td>
                    <td className="text-right font-mono">
                      {entry.estimatedHours.toFixed(2)}
                    </td>
                    <td>{entry.requestedAt.split("T")[0]}</td>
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

      {/* Request Detail Modal */}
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
                <h3 className="font-bold text-lg">{t("requestDetails")}</h3>
                <span
                  className={`badge ${STATUS_BADGE[selectedEntry.status] ?? "badge-ghost"} mt-1`}
                >
                  {STATUS_LABELS[selectedEntry.status] ?? selectedEntry.status}
                </span>
              </div>
              <button
                className="btn btn-sm btn-ghost btn-circle"
                onClick={() => setSelectedEntry(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Request Info */}
            <div className="space-y-4">
              {/* Basic Info */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("requester")}
                  </div>
                  <div className="font-medium">
                    {selectedEntry.requesterName}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("project")}
                  </div>
                  <div className="font-medium">{selectedEntry.projectId}</div>
                  {selectedEntry.projectName &&
                    selectedEntry.projectName !== selectedEntry.projectId && (
                      <div className="text-xs text-base-content/50">
                        {selectedEntry.projectName}
                      </div>
                    )}
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("requestedAt")}
                  </div>
                  <div className="font-medium">
                    {selectedEntry.requestedAt.split("T")[0]}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("turnaround")}
                  </div>
                  <div className="font-medium">
                    {selectedEntry.turnaroundDays != null
                      ? `${selectedEntry.turnaroundDays.toFixed(1)} ${t("days")}`
                      : "-"}
                  </div>
                </div>
              </div>

              {/* Reason */}
              <div>
                <div className="text-sm text-base-content/60 mb-1">
                  {t("userReason")}
                </div>
                <div className="bg-base-200 rounded-lg p-3 text-sm">
                  {selectedEntry.userReason || t("noReason")}
                </div>
              </div>

              {/* Hours */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("estimatedHours")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.estimatedHours.toFixed(2)}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("actualHours")}
                  </div>
                  <div className="font-mono font-medium">
                    {selectedEntry.actualHours != null
                      ? selectedEntry.actualHours.toFixed(2)
                      : "-"}
                  </div>
                </div>
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("hoursVariance")}
                  </div>
                  <div
                    className={`font-mono font-medium ${
                      selectedEntry.hoursVariance != null &&
                      selectedEntry.hoursVariance > 0
                        ? "text-error"
                        : selectedEntry.hoursVariance != null &&
                            selectedEntry.hoursVariance < 0
                          ? "text-success"
                          : ""
                    }`}
                  >
                    {selectedEntry.hoursVariance != null
                      ? `${selectedEntry.hoursVariance > 0 ? "+" : ""}${selectedEntry.hoursVariance.toFixed(2)}`
                      : "-"}
                  </div>
                </div>
              </div>

              <div className="divider my-2" />

              {/* PM Decision */}
              <div>
                <h4 className="font-semibold text-sm mb-2">
                  {t("pmDecision")}
                </h4>
                {selectedEntry.pmName ? (
                  <div className="bg-base-200 rounded-lg p-3 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-base-content/60">
                        {t("decidedBy")}
                      </span>
                      <span className="font-medium">
                        {selectedEntry.pmName}
                      </span>
                    </div>
                    {selectedEntry.pmDecisionAt && (
                      <div className="flex justify-between text-sm">
                        <span className="text-base-content/60">
                          {t("decidedAt")}
                        </span>
                        <span>
                          {selectedEntry.pmDecisionAt.split("T")[0]}
                        </span>
                      </div>
                    )}
                    <div className="text-sm mt-1">
                      <span className="text-base-content/60">
                        {t("reason")}:{" "}
                      </span>
                      <span>
                        {selectedEntry.pmReason || t("noReason")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-base-content/40 italic">-</div>
                )}
              </div>

              {/* GM Decision */}
              <div>
                <h4 className="font-semibold text-sm mb-2">
                  {t("gmDecision")}
                </h4>
                {selectedEntry.gmName ? (
                  <div className="bg-base-200 rounded-lg p-3 space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="text-base-content/60">
                        {t("decidedBy")}
                      </span>
                      <span className="font-medium">
                        {selectedEntry.gmName}
                      </span>
                    </div>
                    {selectedEntry.gmDecisionAt && (
                      <div className="flex justify-between text-sm">
                        <span className="text-base-content/60">
                          {t("decidedAt")}
                        </span>
                        <span>
                          {selectedEntry.gmDecisionAt.split("T")[0]}
                        </span>
                      </div>
                    )}
                    <div className="text-sm mt-1">
                      <span className="text-base-content/60">
                        {t("reason")}:{" "}
                      </span>
                      <span>
                        {selectedEntry.gmReason || t("noReason")}
                      </span>
                    </div>
                  </div>
                ) : (
                  <div className="text-sm text-base-content/40 italic">-</div>
                )}
              </div>

              {/* Denied By (if applicable) */}
              {selectedEntry.deniedBy && (
                <div>
                  <div className="text-sm text-base-content/60">
                    {t("deniedBy")}
                  </div>
                  <div className="font-medium text-error">
                    {selectedEntry.deniedBy}
                  </div>
                </div>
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
