"use client";

import { useState, useMemo } from "react";
import { useTranslations } from "next-intl";
import { ReportingLine } from "@/lib/api/admin";
import { ProjectSummary } from "@/types/project";

interface ReportingLinesTableProps {
  reportingLines: ReportingLine[];
  projects: ProjectSummary[];
  onDelete: (reportingLineId: number) => void;
}

interface HierarchyNode {
  gm: { id: number; name: string };
  project: { code: string; name: string };
  pm?: { id: number; name: string; reportingLineId?: number };
  users: { id: number; name: string; reportingLineId: number }[];
}

export default function ReportingLinesTable({
  reportingLines,
  projects,
  onDelete,
}: ReportingLinesTableProps) {
  const t = useTranslations("admin.hierarchy");

  const [searchTerm, setSearchTerm] = useState("");
  const [filterProject, setFilterProject] = useState<string>("all");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  // Get project name from code
  const getProjectName = (projectCode: string) => {
    const project = projects.find((p) => p.projectCode === projectCode);
    return project?.projectDescription || projectCode;
  };

  // Build hierarchy structure
  const hierarchies = useMemo(() => {
    const hierarchyMap = new Map<string, HierarchyNode>();

    // First pass: Process GM relationships to establish the base hierarchy
    reportingLines.forEach((rl) => {
      const key = `${rl.projectId}`;

      if (rl.managerRole === "GM") {
        // This is either a PM → GM or User → GM line
        if (rl.reporter.role === "PM") {
          // PM → GM relationship
          const existingHierarchy = hierarchyMap.get(key);
          if (existingHierarchy) {
            existingHierarchy.gm = { id: rl.manager.id, name: rl.manager.displayName };
            existingHierarchy.pm = {
              id: rl.reporter.id,
              name: rl.reporter.displayName,
              reportingLineId: rl.id,
            };
          } else {
            hierarchyMap.set(key, {
              gm: { id: rl.manager.id, name: rl.manager.displayName },
              project: { code: rl.projectId, name: getProjectName(rl.projectId) },
              pm: {
                id: rl.reporter.id,
                name: rl.reporter.displayName,
                reportingLineId: rl.id,
              },
              users: [],
            });
          }
        } else {
          // User → GM (direct reporting)
          const existingHierarchy = hierarchyMap.get(key);
          if (existingHierarchy) {
            existingHierarchy.users.push({
              id: rl.reporter.id,
              name: rl.reporter.displayName,
              reportingLineId: rl.id,
            });
          } else {
            hierarchyMap.set(key, {
              gm: { id: rl.manager.id, name: rl.manager.displayName },
              project: { code: rl.projectId, name: getProjectName(rl.projectId) },
              users: [
                {
                  id: rl.reporter.id,
                  name: rl.reporter.displayName,
                  reportingLineId: rl.id,
                },
              ],
            });
          }
        }
      }
    });

    // Second pass: Process PM relationships (User → PM)
    reportingLines.forEach((rl) => {
      const key = `${rl.projectId}`;

      if (rl.managerRole === "PM") {
        // User → PM relationship
        // Find the PM→GM line to get the GM
        const pmToGmLine = reportingLines.find(
          (line) =>
            line.managerRole === "GM" &&
            line.reporter.id === rl.manager.id &&
            line.projectId === rl.projectId
        );

        const existingHierarchy = hierarchyMap.get(key);
        const user = {
          id: rl.reporter.id,
          name: rl.reporter.displayName,
          reportingLineId: rl.id,
        };

        if (existingHierarchy) {
          // Add user to existing hierarchy
          existingHierarchy.users.push(user);
          // Update PM info if not already set
          if (!existingHierarchy.pm) {
            existingHierarchy.pm = {
              id: rl.manager.id,
              name: rl.manager.displayName,
            };
          }
        } else {
          // Create new hierarchy entry
          if (pmToGmLine) {
            // We have the full chain
            hierarchyMap.set(key, {
              gm: { id: pmToGmLine.manager.id, name: pmToGmLine.manager.displayName },
              project: { code: rl.projectId, name: getProjectName(rl.projectId) },
              pm: {
                id: rl.manager.id,
                name: rl.manager.displayName,
                reportingLineId: pmToGmLine.id,
              },
              users: [user],
            });
          } else {
            // PM→GM line doesn't exist (shouldn't happen with proper bulk create)
            hierarchyMap.set(key, {
              gm: { id: 0, name: "Unknown GM" },
              project: { code: rl.projectId, name: getProjectName(rl.projectId) },
              pm: { id: rl.manager.id, name: rl.manager.displayName },
              users: [user],
            });
          }
        }
      }
    });

    return Array.from(hierarchyMap.values());
  }, [reportingLines, projects]);

  // Filter hierarchies
  const filteredHierarchies = useMemo(() => {
    return hierarchies.filter((h) => {
      // Filter by project
      if (filterProject !== "all" && h.project.code !== filterProject) {
        return false;
      }

      // Search by GM, PM, project, or user names
      if (searchTerm) {
        const search = searchTerm.toLowerCase();
        const matchesGM = h.gm.name.toLowerCase().includes(search);
        const matchesPM = h.pm?.name.toLowerCase().includes(search);
        const matchesProject =
          h.project.code.toLowerCase().includes(search) ||
          h.project.name.toLowerCase().includes(search);
        const matchesUser = h.users.some((u) => u.name.toLowerCase().includes(search));

        if (!matchesGM && !matchesPM && !matchesProject && !matchesUser) {
          return false;
        }
      }

      return true;
    });
  }, [hierarchies, searchTerm, filterProject]);

  // Pagination
  const totalPages = Math.ceil(filteredHierarchies.length / itemsPerPage);
  const paginatedHierarchies = filteredHierarchies.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleDelete = (reportingLine: { id: number; name: string; role?: string }) => {
    const confirmMessage = `${t("confirmDelete")}\n\n${reportingLine.name}${
      reportingLine.role ? ` (${reportingLine.role})` : ""
    }`;

    if (confirm(confirmMessage)) {
      onDelete(reportingLine.id);
    }
  };

  return (
    <div className="space-y-4">
      {/* Search and Filter Controls */}
      <div className="flex flex-col sm:flex-row gap-4">
        {/* Search */}
        <div className="form-control flex-1">
          <input
            type="text"
            placeholder={t("searchPlaceholder")}
            className="input input-bordered w-full"
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setCurrentPage(1);
            }}
          />
        </div>

        {/* Filter by Project */}
        <div className="form-control">
          <select
            className="select select-bordered"
            value={filterProject}
            onChange={(e) => {
              setFilterProject(e.target.value);
              setCurrentPage(1);
            }}
          >
            <option value="all">{t("allProjects")}</option>
            {projects.map((project) => (
              <option key={project.projectCode} value={project.projectCode}>
                {project.projectCode}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Results Count */}
      <div className="text-sm text-gray-600">
        {t("showingHierarchies", { count: filteredHierarchies.length })}
        {searchTerm || filterProject !== "all"
          ? ` ${t("filteredFrom", { total: hierarchies.length })}`
          : ""}
      </div>

      {/* Hierarchy Display */}
      {filteredHierarchies.length === 0 ? (
        <div className="card bg-base-200">
          <div className="card-body text-center py-12 text-gray-500">
            {hierarchies.length === 0 ? (
              <>
                <svg
                  className="w-16 h-16 mx-auto mb-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                  />
                </svg>
                <p>{t("noReportingLines")}</p>
                <p className="text-sm">{t("clickMakeReportingLine")}</p>
              </>
            ) : (
              <>
                <svg
                  className="w-16 h-16 mx-auto mb-4 text-gray-400"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                  />
                </svg>
                <p>{t("noReportingLinesMatch")}</p>
              </>
            )}
          </div>
        </div>
      ) : (
        <>
          <div className="space-y-4">
            {paginatedHierarchies.map((hierarchy, index) => (
              <div key={index} className="card bg-base-100 shadow-md border border-base-300">
                <div className="card-body p-4">
                  {/* Hierarchy Chain Header */}
                  <div className="flex items-center gap-2 mb-3 pb-3 border-b border-base-300">
                    <div className="flex items-center gap-2 flex-wrap">
                      {/* GM */}
                      <div className="badge badge-secondary badge-lg font-semibold">
                        {t("gmLabel", { name: hierarchy.gm.name })}
                      </div>

                      {/* Arrow */}
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>

                      {/* Project */}
                      <div className="badge badge-info badge-lg">
                        {hierarchy.project.code}
                      </div>

                      {hierarchy.pm && (
                        <>
                          {/* Arrow */}
                          <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                          </svg>

                          {/* PM */}
                          <div className="badge badge-primary badge-lg">
                            {t("pmLabel", { name: hierarchy.pm.name })}
                          </div>
                        </>
                      )}

                      {/* Arrow to Users */}
                      <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
                      </svg>

                      {/* Users Count */}
                      <div className="badge badge-accent badge-lg">
                        {t("usersCount", { count: hierarchy.users.length })}
                      </div>
                    </div>
                  </div>

                  {/* Delete PM → GM Line (if exists) */}
                  {hierarchy.pm?.reportingLineId && (
                    <div className="flex items-center justify-between p-2 bg-base-200 rounded mb-2">
                      <span className="text-sm">
                        <span className="font-semibold">{hierarchy.pm.name}</span> → <span className="font-semibold">{hierarchy.gm.name}</span> {t("pmReportsToGm")}
                      </span>
                      <button
                        className="btn btn-sm btn-ghost btn-error"
                        onClick={() =>
                          handleDelete({
                            id: hierarchy.pm!.reportingLineId!,
                            name: `${hierarchy.pm!.name} → ${hierarchy.gm.name}`,
                            role: "PM→GM",
                          })
                        }
                        title={t("deletePmGmLine")}
                      >
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                          />
                        </svg>
                      </button>
                    </div>
                  )}

                  {/* Users List */}
                  <div className="space-y-1">
                    {hierarchy.users.map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-2 hover:bg-base-200 rounded"
                      >
                        <span className="text-sm">{user.name}</span>
                        <button
                          className="btn btn-sm btn-ghost btn-error"
                          onClick={() =>
                            handleDelete({
                              id: user.reportingLineId,
                              name: user.name,
                            })
                          }
                          title={t("deleteUserLine")}
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex justify-center gap-2 mt-4">
              <button
                className="btn btn-sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                {t("previous")}
              </button>
              <div className="flex items-center gap-2">
                {Array.from({ length: totalPages }, (_, i) => i + 1)
                  .filter(
                    (page) =>
                      page === 1 ||
                      page === totalPages ||
                      Math.abs(page - currentPage) <= 2
                  )
                  .map((page, index, array) => (
                    <>
                      {index > 0 && array[index - 1] !== page - 1 && (
                        <span key={`ellipsis-${page}`}>...</span>
                      )}
                      <button
                        key={page}
                        className={`btn btn-sm ${
                          currentPage === page ? "btn-active" : ""
                        }`}
                        onClick={() => setCurrentPage(page)}
                      >
                        {page}
                      </button>
                    </>
                  ))}
              </div>
              <button
                className="btn btn-sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                {t("next")}
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
