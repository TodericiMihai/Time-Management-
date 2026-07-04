"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { ProjectBreakdown } from "@/types/pm";
import { getAllPMProjectBreakdowns } from "@/lib/api/pm";
import { translateBackendError } from "@/lib/utils/translateError";
import * as XLSX from "xlsx";

interface ProjectStatsModalProps {
  isOpen: boolean;
  onClose: () => void;
  pmId: number;
}

export default function ProjectStatsModal({
  isOpen,
  onClose,
  pmId,
}: ProjectStatsModalProps) {
  const t = useTranslations("pm");
  const [projects, setProjects] = useState<ProjectBreakdown[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (isOpen) {
      fetchProjects();
    }
  }, [isOpen, pmId]);

  const fetchProjects = async () => {
    try {
      setIsLoading(true);
      setError(null);
      const data = await getAllPMProjectBreakdowns(pmId);
      setProjects(data);
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : t("stats.failedToLoad");
      setError(translateBackendError(errorMessage, t));
    } finally {
      setIsLoading(false);
    }
  };

  const handleExportToExcel = () => {
    // Prepare data for export
    const exportData = filteredProjects.map((project) => ({
      [t("stats.project")]: project.projectId,
      [t("approvalModal.projectName")]: project.projectName,
      [t("stats.requests")]: project.requestCount,
      [t("stats.approved")]: project.approvedCount,
      [t("stats.totalHrs")]: project.totalHours.toFixed(1),
    }));

    // Create worksheet
    const ws = XLSX.utils.json_to_sheet(exportData);

    // Create workbook
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, t("stats.allProjectStats"));

    // Generate file name with timestamp
    const timestamp = new Date().toISOString().split("T")[0];
    const fileName = `PM_Project_Statistics_${timestamp}.xlsx`;

    // Download file
    XLSX.writeFile(wb, fileName);
  };

  const filteredProjects = projects.filter(
    (project) =>
      project.projectId.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.projectName.toLowerCase().includes(searchQuery.toLowerCase())
  );

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-5xl">
        <div className="flex justify-between items-center mb-4">
          <h3 className="font-bold text-xl">{t("stats.allProjectStats")}</h3>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
          >
            ✕
          </button>
        </div>

        {/* Actions Bar */}
        <div className="flex justify-between items-center mb-4 gap-4">
          <input
            type="text"
            placeholder={t("stats.searchProjects")}
            className="input input-bordered flex-1"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
          <button
            className="btn btn-success gap-2"
            onClick={handleExportToExcel}
            disabled={isLoading || projects.length === 0}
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
            {t("stats.exportToExcel")}
          </button>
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
              <button onClick={fetchProjects} className="btn btn-sm">
                {t("stats.retry")}
              </button>
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              {searchQuery
                ? t("stats.noProjectsMatch")
                : t("stats.noProjectData")}
            </div>
          ) : (
            <table className="table table-zebra w-full">
              <thead className="sticky top-0 bg-base-200">
                <tr>
                  <th>{t("stats.project")}</th>
                  <th>{t("stats.requests")}</th>
                  <th>{t("stats.approved")}</th>
                  <th>{t("stats.totalHrs")}</th>
                </tr>
              </thead>
              <tbody>
                {filteredProjects.map((project) => (
                  <tr key={project.projectId}>
                    <td>
                      <div className="font-medium">{project.projectId}</div>
                      <div className="text-xs text-gray-500">
                        {project.projectName}
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-ghost">
                        {project.requestCount}
                      </span>
                    </td>
                    <td>
                      <span className="badge badge-success">
                        {project.approvedCount}
                      </span>
                    </td>
                    <td className="font-semibold text-primary">
                      {project.totalHours.toFixed(1)}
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
            {t("stats.showingProjects", { count: filteredProjects.length, total: projects.length })}
          </div>
          <button onClick={onClose} className="btn">
            {t("stats.close")}
          </button>
        </div>
      </div>
    </div>
  );
}
