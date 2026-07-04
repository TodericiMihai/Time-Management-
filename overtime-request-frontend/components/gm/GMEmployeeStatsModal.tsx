"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { EmployeeBreakdown } from "@/types/pm";
import { getAllGMEmployeeBreakdowns } from "@/lib/api/gm";
import { translateBackendError } from "@/lib/utils/translateError";
import * as XLSX from "xlsx";

interface GMEmployeeStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  gmId: number;
}

export default function GMEmployeeStatsModal({
  isOpen,
  onClose,
  gmId,
}: GMEmployeeStatsModalProps) {
  const [employees, setEmployees] = useState<EmployeeBreakdown[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedYear, setSelectedYear] = useState<number | undefined>(
    new Date().getFullYear()
  );
  const [selectedMonth, setSelectedMonth] = useState<number | undefined>(
    new Date().getMonth() + 1
  );
  const [showFilters, setShowFilters] = useState(false);

  const t = useTranslations('gm.stats');
  const tMonths = useTranslations('gm.months');
  const tErrors = useTranslations('errors');

  useEffect(() => {
    if (isOpen) {
      fetchEmployees();
    }
  }, [isOpen, gmId, selectedYear, selectedMonth]);

  const fetchEmployees = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getAllGMEmployeeBreakdowns(gmId, selectedYear, selectedMonth);
      setEmployees(data);
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : t('failedToLoadEmployees');
      setError(translateBackendError(errorMsg, tErrors));
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportToExcel = () => {
    // Prepare data for export
    const exportData = filteredEmployees.map((emp) => ({
      "Employee Name": emp.employeeName,
      "Pending Requests": emp.pendingCount,
      "Approved Requests": emp.approvedCount,
      "Total Estimated Hours": emp.totalEstimatedHours.toFixed(1),
      "Total Approved Hours": emp.totalApprovedHours.toFixed(1),
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Employee Statistics");

    // Generate file name with filter info
    const timestamp = new Date().toISOString().split("T")[0];
    const filterInfo = selectedYear && selectedMonth
      ? `_${selectedYear}_${String(selectedMonth).padStart(2, "0")}`
      : "";
    const fileName = `GM_Employee_Statistics${filterInfo}_${timestamp}.xlsx`;

    // Download file
    XLSX.writeFile(wb, fileName);
  };

  const handleClearFilters = () => {
    setSelectedYear(undefined);
    setSelectedMonth(undefined);
  };

  const filteredEmployees = employees.filter((emp) =>
    emp.employeeName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // Generate years for dropdown (current year and 5 years back)
  const currentYear = new Date().getFullYear();
  const years = Array.from({ length: 6 }, (_, i) => currentYear - i);

  // Month names using translations
  const months = [
    { value: 1, label: tMonths('january') },
    { value: 2, label: tMonths('february') },
    { value: 3, label: tMonths('march') },
    { value: 4, label: tMonths('april') },
    { value: 5, label: tMonths('may') },
    { value: 6, label: tMonths('june') },
    { value: 7, label: tMonths('july') },
    { value: 8, label: tMonths('august') },
    { value: 9, label: tMonths('september') },
    { value: 10, label: tMonths('october') },
    { value: 11, label: tMonths('november') },
    { value: 12, label: tMonths('december') },
  ];

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-5xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-xl">{t('allEmployeeStats')}</h3>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
          >
            ✕
          </button>
        </div>

        {/* Actions Bar */}
        <div className="flex flex-col gap-3 mb-4">
          <div className="flex justify-between items-center gap-4">
            <input
              type="text"
              placeholder={t('searchEmployees')}
              className="input input-bordered flex-1"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            <button
              className="btn btn-outline btn-primary gap-2"
              onClick={() => setShowFilters(!showFilters)}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"
                />
              </svg>
              {t('filters')}
            </button>
            <button
              className="btn btn-success gap-2"
              onClick={handleExportToExcel}
              disabled={isLoading || employees.length === 0}
            >
              <svg
                className="w-5 h-5"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
              {t('exportToExcel')}
            </button>
          </div>

          {/* Filter Panel */}
          {showFilters && (
            <div className="bg-base-200 p-4 rounded-lg flex flex-wrap gap-3 items-end">
              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">{t('year')}</span>
                </label>
                <select
                  className="select select-bordered"
                  value={selectedYear || ""}
                  onChange={(e) =>
                    setSelectedYear(e.target.value ? parseInt(e.target.value) : undefined)
                  }
                >
                  <option value="">{t('allYears')}</option>
                  {years.map((year) => (
                    <option key={year} value={year}>
                      {year}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-control">
                <label className="label">
                  <span className="label-text font-semibold">{t('month')}</span>
                </label>
                <select
                  className="select select-bordered"
                  value={selectedMonth || ""}
                  onChange={(e) =>
                    setSelectedMonth(e.target.value ? parseInt(e.target.value) : undefined)
                  }
                >
                  <option value="">{t('allMonths')}</option>
                  {months.map((month) => (
                    <option key={month.value} value={month.value}>
                      {month.label}
                    </option>
                  ))}
                </select>
              </div>

              <button
                className="btn btn-ghost btn-sm"
                onClick={handleClearFilters}
              >
                {t('clearFilters')}
              </button>

              {(selectedYear || selectedMonth) && (
                <div className="text-sm text-info ml-auto">
                  {t('showing', {
                    period: selectedYear && selectedMonth
                      ? `${months.find((m) => m.value === selectedMonth)?.label} ${selectedYear}`
                      : selectedYear
                      ? `${selectedYear}`
                      : selectedMonth
                      ? `${months.find((m) => m.value === selectedMonth)?.label}`
                      : ""
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Content */}
        <div className="overflow-x-auto max-h-96">
          {isLoading ? (
            <div className="flex justify-center items-center py-8">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : error ? (
            <div className="alert alert-error">
              <span>{error}</span>
              <button onClick={fetchEmployees} className="btn btn-sm">
                {t('retry')}
              </button>
            </div>
          ) : filteredEmployees.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {searchQuery
                ? t('noEmployeesMatch')
                : t('noEmployeeData')}
            </div>
          ) : (
            <table className="table table-zebra w-full">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t('employee')}</th>
                  <th>{t('pending')}</th>
                  <th>{t('approved')}</th>
                  <th>{t('estimatedHrs')}</th>
                  <th>{t('approvedHrs')}</th>
                </tr>
              </thead>
              <tbody>
                {filteredEmployees.map((employee) => (
                  <tr key={employee.employeeId}>
                    <td className="font-medium">{employee.employeeName}</td>
                    <td>
                      <span className="badge badge-warning">
                        {employee.pendingCount}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-success">
                        {employee.approvedCount}
                      </span>
                    </td>
                    <td className="font-semibold">
                      {employee.totalEstimatedHours.toFixed(1)}
                    </td>
                    <td className="font-semibold text-success">
                      {employee.totalApprovedHours.toFixed(1)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Footer */}
        <div className="modal-action">
          <div className="text-sm text-gray-500">
            {t('showingEmployees', { count: filteredEmployees.length, total: employees.length })}
          </div>
          <button onClick={onClose} className="btn">
            {t('close')}
          </button>
        </div>
      </div>
    </div>
  );
}
