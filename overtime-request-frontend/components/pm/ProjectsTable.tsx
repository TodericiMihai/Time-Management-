"use client";

import { useTranslations } from "next-intl";
import { useRef, useEffect, useState } from "react";
import { Project } from "@/types/project";

interface ProjectsTableProps {
  projects: Project[];
  onViewDetails: (project: Project) => void;
  onEdit: (project: Project) => void;
  onArchive: (projectCode: string) => void;
  onRestore: (projectCode: string) => void;
  onManageTeam?: (project: Project) => void;
  onAssignTask?: (project: Project) => void;
  onViewTasks?: (project: Project) => void;
  canEdit?: boolean;
  canArchive?: boolean;
  canManageTeam?: boolean;
  canAssignTask?: boolean;
  canViewTasks?: boolean;
}

export default function ProjectsTable({
  projects,
  onViewDetails,
  onEdit,
  onArchive,
  onRestore,
  onManageTeam,
  onAssignTask,
  onViewTasks,
  canEdit = true,
  canArchive = true,
  canManageTeam = true,
  canAssignTask = true,
  canViewTasks = true,
}: ProjectsTableProps) {
  const t = useTranslations("pm.projectsTable");
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const topScrollRef = useRef<HTMLDivElement>(null);
  const [scrollWidth, setScrollWidth] = useState(0);
  const [confirmingArchiveCode, setConfirmingArchiveCode] = useState<string | null>(null);
  const [popoverPosition, setPopoverPosition] = useState<{ top: number; left: number } | null>(null);
  const popoverRef = useRef<HTMLDivElement>(null);
  const buttonRefs = useRef<Map<string, HTMLButtonElement>>(new Map());

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setConfirmingArchiveCode(null);
        setPopoverPosition(null);
      }
    }

    if (confirmingArchiveCode !== null) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [confirmingArchiveCode]);

  const handleArchiveButtonClick = (projectCode: string, buttonElement: HTMLButtonElement) => {
    const rect = buttonElement.getBoundingClientRect();
    // Position popover above the button, aligned to the right
    setPopoverPosition({
      top: rect.top - 8, // 8px gap above button
      left: rect.right - 220, // Align right edge (220px is min-width of popover)
    });
    setConfirmingArchiveCode(projectCode);
  };

  const handleConfirmArchive = (projectCode: string, isArchived: boolean) => {
    setConfirmingArchiveCode(null);
    setPopoverPosition(null);
    if (isArchived) {
      onRestore(projectCode);
    } else {
      onArchive(projectCode);
    }
  };

  const handleCancelArchive = () => {
    setConfirmingArchiveCode(null);
    setPopoverPosition(null);
  };

  // Sync scroll positions between top scrollbar and table container
  useEffect(() => {
    const scrollContainer = scrollContainerRef.current;
    const topScroll = topScrollRef.current;

    if (!scrollContainer || !topScroll) return;

    // Set the width of the top scrollbar content to match the table
    const updateScrollWidth = () => {
      setScrollWidth(scrollContainer.scrollWidth);
    };

    updateScrollWidth();

    // Update on resize
    const resizeObserver = new ResizeObserver(updateScrollWidth);
    resizeObserver.observe(scrollContainer);

    // Sync scrolling
    const handleTopScroll = () => {
      if (scrollContainer && topScroll) {
        scrollContainer.scrollLeft = topScroll.scrollLeft;
      }
    };

    const handleContainerScroll = () => {
      if (scrollContainer && topScroll) {
        topScroll.scrollLeft = scrollContainer.scrollLeft;
      }
    };

    topScroll.addEventListener("scroll", handleTopScroll);
    scrollContainer.addEventListener("scroll", handleContainerScroll);

    return () => {
      resizeObserver.disconnect();
      topScroll.removeEventListener("scroll", handleTopScroll);
      scrollContainer.removeEventListener("scroll", handleContainerScroll);
    };
  }, [projects]);

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const getTypeBadge = (type: string | null) => {
    switch (type) {
      case "P":
        return <span className="badge badge-primary badge-sm">{t("typeP")}</span>;
      case "P+E":
        return <span className="badge badge-accent badge-sm">{t("typePE")}</span>;
      case "E":
        return <span className="badge badge-secondary badge-sm">{t("typeE")}</span>;
      case "S":
        return <span className="badge badge-info badge-sm">{t("typeS")}</span>;
      default:
        return <span className="badge badge-ghost badge-sm">-</span>;
    }
  };

  const getStatusBadge = (isArchived: boolean, isActive: boolean) => {
    if (isArchived) {
      return <span className="badge badge-error badge-sm">{t("statusArchived")}</span>;
    }
    if (isActive) {
      return <span className="badge badge-success badge-sm">{t("statusActive")}</span>;
    }
    return <span className="badge badge-warning badge-sm">{t("statusInactive")}</span>;
  };

  if (projects.length === 0) {
    return (
      <div className="text-center py-12">
        <svg
          className="w-16 h-16 mx-auto text-gray-300 mb-4"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={1.5}
            d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z"
          />
        </svg>
        <p className="text-gray-500 text-lg">{t("noProjects")}</p>
      </div>
    );
  }

  return (
    <div>
      {/* Top scrollbar - synced with table */}
      <div
        ref={topScrollRef}
        className="overflow-x-auto overflow-y-hidden mb-2"
        style={{ height: "12px" }}
      >
        <div style={{ width: scrollWidth, height: "1px" }} />
      </div>
      {/* Table container - overflow-y-visible allows popover to extend above table */}
      <div ref={scrollContainerRef} className="overflow-x-auto overflow-y-visible">
        <table className="table table-zebra w-full">
        <thead>
          <tr>
            <th>{t("code")}</th>
            <th>{t("description")}</th>
            <th>{t("type")}</th>
            <th>{t("location")}</th>
            <th>{t("startDate")}</th>
            <th>{t("endDate")}</th>
            <th>{t("status")}</th>
            <th>{t("manager")}</th>
            <th>{t("actions")}</th>
          </tr>
        </thead>
        <tbody>
          {projects.map((project) => (
            <tr key={project.id} className="hover cursor-pointer" onClick={() => onViewDetails(project)}>
              <td className="text-sm font-bold text-primary">{project.projectCode}</td>
              <td>
                <div className="max-w-xs truncate" title={project.projectDescription}>
                  {project.projectDescription}
                </div>
              </td>
              <td>{getTypeBadge(project.projectType)}</td>
              <td className="text-sm">{project.location || "-"}</td>
              <td className="text-sm">{formatDate(project.startDate)}</td>
              <td className="text-sm">{formatDate(project.endDate)}</td>
              <td>{getStatusBadge(project.isArchived, project.isActive)}</td>
              <td className="text-sm">{project.projectManagerName || "-"}</td>
              <td>
                <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                  {canEdit && (
                    <button
                      onClick={() => onEdit(project)}
                      className="btn btn-ghost btn-xs gap-1"
                      title={t("edit")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                    </button>
                  )}
                  {canManageTeam && onManageTeam && !project.isArchived && (
                    <button
                      onClick={() => onManageTeam(project)}
                      className="btn btn-ghost btn-xs gap-1"
                      title={t("manageTeam")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                        />
                      </svg>
                    </button>
                  )}
                  {canAssignTask && onAssignTask && !project.isArchived && (
                    <button
                      onClick={() => onAssignTask(project)}
                      className="btn btn-ghost btn-xs gap-1"
                      title={t("assignTask")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
                        />
                      </svg>
                    </button>
                  )}
                  {canViewTasks && onViewTasks && (
                    <button
                      onClick={() => onViewTasks(project)}
                      className="btn btn-ghost btn-xs gap-1"
                      title={t("viewTasks")}
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"
                        />
                      </svg>
                    </button>
                  )}
                  {canArchive && (
                    <button
                      onClick={(e) => handleArchiveButtonClick(project.projectCode, e.currentTarget)}
                      className={`btn btn-ghost btn-xs gap-1 ${project.isArchived ? 'text-success' : 'text-error'}`}
                      title={project.isArchived ? t("restore") : t("archive")}
                    >
                      {project.isArchived ? (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                          />
                        </svg>
                      ) : (
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                          />
                        </svg>
                      )}
                    </button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
        </table>
      </div>

      {/* Fixed position popover - renders outside table overflow */}
      {confirmingArchiveCode && popoverPosition && (() => {
        const project = projects.find(p => p.projectCode === confirmingArchiveCode);
        if (!project) return null;
        return (
          <div
            ref={popoverRef}
            className="fixed z-[9999] bg-base-100 border border-base-300 rounded-lg shadow-lg p-3 min-w-[220px]"
            style={{
              top: popoverPosition.top,
              left: popoverPosition.left,
              transform: 'translateY(-100%)',
            }}
          >
            <p className="text-sm font-medium mb-3">
              {project.isArchived ? t("unarchiveConfirmMessage") : t("archiveConfirmMessage")}
            </p>
            <div className="flex gap-2 justify-end">
              <button
                onClick={handleCancelArchive}
                className="btn btn-ghost btn-sm"
              >
                {t("no")}
              </button>
              <button
                onClick={() => handleConfirmArchive(project.projectCode, project.isArchived)}
                className="btn btn-sm btn-primary"
              >
                {t("yes")}
              </button>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
