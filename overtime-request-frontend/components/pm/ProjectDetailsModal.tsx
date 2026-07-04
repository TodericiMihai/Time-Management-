"use client";

import { useTranslations } from "next-intl";
import { Project } from "@/types/project";

interface ProjectDetailsModalProps {
  isOpen: boolean;
  project: Project | null;
  onClose: () => void;
  onEdit: () => void;
  onArchive: (projectCode: string) => void;
  onRestore: (projectCode: string) => void;
  canEdit?: boolean;
  canArchive?: boolean;
}

export default function ProjectDetailsModal({
  isOpen,
  project,
  onClose,
  onEdit,
  onArchive,
  onRestore,
  canEdit = true,
  canArchive = true,
}: ProjectDetailsModalProps) {
  const t = useTranslations("pm.projectDetails");
  const tTable = useTranslations("pm.projectsTable");
  const tCommon = useTranslations("common");

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const formatDateTime = (dateString: string | null) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, "0");
    const minutes = String(date.getMinutes()).padStart(2, "0");
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const getTypeBadge = (type: string | null) => {
    if (type === "P") {
      return <span className="badge badge-primary">{tTable("typeP")}</span>;
    }
    if (type === "PE") {
      return <span className="badge badge-primary">{tTable("typePE")}</span>;
    }
    if (type === "E") {
      return <span className="badge badge-secondary">{tTable("typeE")}</span>;
    }
    if (type === "S") {
      return <span className="badge badge-info">{tTable("typeS")}</span>;
    }
    return <span className="badge badge-ghost">-</span>;
  };

  const getStatusBadge = (isArchived: boolean, isActive: boolean) => {
    if (isArchived) {
      return <span className="badge badge-error">{tTable("statusArchived")}</span>;
    }
    if (isActive) {
      return <span className="badge badge-success">{tTable("statusActive")}</span>;
    }
    return <span className="badge badge-warning">{tTable("statusInactive")}</span>;
  };

  if (!isOpen || !project) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-2xl">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="font-bold text-2xl">{t("title")}</h3>
            <p className="text-gray-500 mt-1">{project.projectCode}</p>
          </div>
          {getStatusBadge(project.isArchived, project.isActive)}
        </div>

        <div className="space-y-6">
          {/* Basic Info */}
          <div className="bg-base-200 rounded-lg p-4">
            <h4 className="font-semibold text-lg mb-3">{t("basicInfo")}</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-gray-500 text-sm">{t("code")}</span>
                <p className="font-mono font-semibold">{project.projectCode}</p>
              </div>
              <div>
                <span className="text-gray-500 text-sm">{t("type")}</span>
                <p>{getTypeBadge(project.projectType)}</p>
              </div>
              <div className="col-span-2">
                <span className="text-gray-500 text-sm">{t("description")}</span>
                <p className="font-medium">{project.projectDescription}</p>
              </div>
              <div>
                <span className="text-gray-500 text-sm">{t("location")}</span>
                <p>{project.location || "-"}</p>
              </div>
              <div>
                <span className="text-gray-500 text-sm">{t("manager")}</span>
                <p>{project.projectManagerName || "-"}</p>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="bg-base-200 rounded-lg p-4">
            <h4 className="font-semibold text-lg mb-3">{t("timeline")}</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-gray-500 text-sm">{t("startDate")}</span>
                <p>{formatDate(project.startDate)}</p>
              </div>
              <div>
                <span className="text-gray-500 text-sm">{t("endDate")}</span>
                <p>{formatDate(project.endDate)}</p>
              </div>
            </div>
          </div>

          {/* Metadata */}
          <div className="bg-base-200 rounded-lg p-4">
            <h4 className="font-semibold text-lg mb-3">{t("metadata")}</h4>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <span className="text-gray-500 text-sm">{t("createdAt")}</span>
                <p className="text-sm">{formatDateTime(project.createdAt)}</p>
              </div>
              <div>
                <span className="text-gray-500 text-sm">{t("updatedAt")}</span>
                <p className="text-sm">{formatDateTime(project.updatedAt)}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="modal-action">
          <button onClick={onClose} className="btn btn-ghost">
            {tCommon("close")}
          </button>

          {canArchive && (
            <>
              {project.isArchived ? (
                <button
                  onClick={() => {
                    onRestore(project.projectCode);
                    onClose();
                  }}
                  className="btn btn-success"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                    />
                  </svg>
                  {t("restore")}
                </button>
              ) : (
                <button
                  onClick={() => {
                    onArchive(project.projectCode);
                    onClose();
                  }}
                  className="btn btn-error btn-outline"
                >
                  <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"
                    />
                  </svg>
                  {t("archive")}
                </button>
              )}
            </>
          )}

          {canEdit && (
            <button onClick={onEdit} className="btn btn-primary">
              <svg className="w-4 h-4 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                />
              </svg>
              {t("edit")}
            </button>
          )}
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
