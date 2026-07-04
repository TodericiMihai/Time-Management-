"use client";

import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { HoursWorkedEntry, UserAttendanceHours } from "@/types/reports";
import {
  ChevronUp,
  ChevronDown,
  Search,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

interface ReportDataTableProps {
  entries: HoursWorkedEntry[];
  attendanceSummary?: UserAttendanceHours[];
}

interface UserRow {
  userId: number;
  userName: string;
  userRole: string;
  totalHours: number;
  entries: HoursWorkedEntry[];
}

type SortField = "userName" | "userRole" | "totalHours";
type SortDirection = "asc" | "desc";

export function ReportDataTable({ entries, attendanceSummary }: ReportDataTableProps) {
  const t = useTranslations("gm.reports.hoursWorked");
  const tCommon = useTranslations("common");

  const [search, setSearch] = useState("");
  const [sortField, setSortField] = useState<SortField>("userName");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedUser, setSelectedUser] = useState<UserRow | null>(null);
  const [detailPage, setDetailPage] = useState(1);
  const pageSize = 15;
  const detailPageSize = 10;

  // Build attendance lookup: userId -> totalHours
  const attendanceLookup = useMemo(() => {
    const map = new Map<number, number>();
    if (attendanceSummary) {
      for (const a of attendanceSummary) {
        map.set(a.userId, a.totalHours);
      }
    }
    return map;
  }, [attendanceSummary]);

  // Group entries by user
  const userRows = useMemo(() => {
    const map = new Map<number, UserRow>();
    for (const entry of entries) {
      const existing = map.get(entry.userId);
      if (existing) {
        existing.totalHours += entry.totalHours;
        existing.entries.push(entry);
      } else {
        map.set(entry.userId, {
          userId: entry.userId,
          userName: entry.userName,
          userRole: entry.userRole,
          totalHours: entry.totalHours,
          entries: [entry],
        });
      }
    }
    return Array.from(map.values());
  }, [entries]);

  // Filter by search
  const filteredRows = useMemo(
    () =>
      userRows.filter(
        (row) =>
          row.userName.toLowerCase().includes(search.toLowerCase()) ||
          row.userRole.toLowerCase().includes(search.toLowerCase())
      ),
    [userRows, search]
  );

  // Sort
  const sortedRows = [...filteredRows].sort((a, b) => {
    if (sortField === "totalHours") {
      return sortDirection === "asc"
        ? a.totalHours - b.totalHours
        : b.totalHours - a.totalHours;
    }
    const aVal = a[sortField];
    const bVal = b[sortField];
    return sortDirection === "asc"
      ? String(aVal).localeCompare(String(bVal))
      : String(bVal).localeCompare(String(aVal));
  });

  // Paginate
  const totalPages = Math.max(1, Math.ceil(sortedRows.length / pageSize));
  const paginatedRows = sortedRows.slice(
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

  function openDetails(user: UserRow) {
    setSelectedUser(user);
    setDetailPage(1);
  }

  // Detail modal pagination
  const detailEntries = selectedUser?.entries ?? [];
  const detailTotalPages = Math.max(
    1,
    Math.ceil(detailEntries.length / detailPageSize)
  );
  const paginatedDetails = detailEntries.slice(
    (detailPage - 1) * detailPageSize,
    detailPage * detailPageSize
  );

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
                  onClick={() => handleSort("userName")}
                >
                  {t("employee")} <SortIcon field="userName" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200"
                  onClick={() => handleSort("userRole")}
                >
                  {t("role")} <SortIcon field="userRole" />
                </th>
                <th
                  className="cursor-pointer hover:bg-base-200 text-right"
                  onClick={() => handleSort("totalHours")}
                >
                  {t("totalHours")} <SortIcon field="totalHours" />
                </th>
                <th className="text-right">{t("attendance")}</th>
                <th className="text-center">{tCommon("actions")}</th>
              </tr>
            </thead>
            <tbody>
              {paginatedRows.length === 0 ? (
                <tr>
                  <td colSpan={5} className="text-center py-8 text-gray-500">
                    {t("noData")}
                  </td>
                </tr>
              ) : (
                paginatedRows.map((row) => (
                  <tr key={row.userId}>
                    <td>{row.userName}</td>
                    <td>
                      <span className="badge badge-ghost">{row.userRole}</span>
                    </td>
                    <td className="text-right font-mono">
                      {row.totalHours.toFixed(2)}
                    </td>
                    <td className="text-right font-mono">
                      {(attendanceLookup.get(row.userId) ?? 0) > 0
                        ? attendanceLookup.get(row.userId)!.toFixed(2)
                        : "—"}
                    </td>
                    <td className="text-center">
                      <button
                        className="btn btn-xs btn-outline btn-primary"
                        onClick={() => openDetails(row)}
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
                to: Math.min(currentPage * pageSize, sortedRows.length),
                total: sortedRows.length,
              })}
            </span>
            <div className="join">
              <button
                className="join-item btn btn-sm"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage(currentPage - 1)}
              >
                «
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
                »
              </button>
            </div>
          </div>
        )}
      </div>

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="modal modal-open" onClick={() => setSelectedUser(null)}>
          <div
            className="modal-box max-w-3xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="font-bold text-lg">{selectedUser.userName}</h3>
                <span className="badge badge-ghost text-sm">
                  {selectedUser.userRole}
                </span>
              </div>
              <button
                className="btn btn-sm btn-ghost btn-circle"
                onClick={() => setSelectedUser(null)}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Summary */}
            <div className="mb-4 text-sm text-base-content/70">
              {t("detailTotalHours")}: {" "}
              <span className="font-semibold text-base-content">
                {selectedUser.totalHours.toFixed(2)}
              </span>
              {" | "}
              {t("detailProjectCount")}: {" "}
              <span className="font-semibold text-base-content">
                {new Set(selectedUser.entries.map((e) => e.projectId)).size}
              </span>
            </div>

            {/* Detail Table */}
            <div className="overflow-x-auto">
              <table className="table table-zebra table-sm">
                <thead>
                  <tr>
                    <th>{t("project")}</th>
                    <th>{t("startDate")}</th>
                    <th className="text-right">{t("hours")}</th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedDetails.map((entry, idx) => (
                    <tr key={`${entry.projectId}-${entry.periodLabel}-${idx}`}>
                      <td>
                        <div className="font-medium">
                          {entry.projectId}
                        </div>
                        {entry.projectName && entry.projectName !== entry.projectId && (
                          <div className="text-xs text-base-content/50">
                            {entry.projectName}
                          </div>
                        )}
                      </td>
                      <td>{entry.periodStart?.split("T")[0]}</td>
                      <td className="text-right font-mono">
                        {entry.totalHours.toFixed(2)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Detail Pagination */}
            {detailTotalPages > 1 && (
              <div className="flex items-center justify-center gap-2 mt-3">
                <button
                  className="btn btn-xs btn-ghost"
                  disabled={detailPage === 1}
                  onClick={() => setDetailPage((p) => p - 1)}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-sm text-base-content/60">
                  {detailPage} / {detailTotalPages}
                </span>
                <button
                  className="btn btn-xs btn-ghost"
                  disabled={detailPage === detailTotalPages}
                  onClick={() => setDetailPage((p) => p + 1)}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            {/* Close */}
            <div className="modal-action">
              <button
                className="btn btn-sm"
                onClick={() => setSelectedUser(null)}
              >
                {tCommon("cancel")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
