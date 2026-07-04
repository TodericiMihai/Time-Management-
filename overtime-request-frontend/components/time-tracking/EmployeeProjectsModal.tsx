"use client";

import { useTranslations } from "next-intl";
import { ProjectTime } from "@/types/time-tracking";

interface EmployeeProjectsModalProps {
  isOpen: boolean;
  employeeName: string;
  projects: ProjectTime[];
  onClose: () => void;
}

export default function EmployeeProjectsModal({
  isOpen,
  employeeName,
  projects,
  onClose,
}: EmployeeProjectsModalProps) {
  const t = useTranslations("timeTracking.employeeProjectsModal");
  const tCommon = useTranslations("common");

  if (!isOpen) return null;

  const sorted = [...projects].sort(
    (a, b) => b.totalHours - a.totalHours
  );

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-3xl">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-bold text-xl">{t("title")}</h3>
            {employeeName && (
              <p className="text-sm text-gray-500 mt-1">{employeeName}</p>
            )}
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label={tCommon("close")}
          >
            ✕
          </button>
        </div>

        <div className="overflow-x-auto bg-base-200 rounded-lg">
          {sorted.length === 0 ? (
            <div className="text-center py-12">
              <p className="text-gray-500">{t("empty")}</p>
            </div>
          ) : (
            <table className="table w-full">
              <thead>
                <tr>
                  <th>{t("project")}</th>
                  <th>{t("code")}</th>
                  <th className="text-right">{t("tasks")}</th>
                  <th className="text-right">{t("hours")}</th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((p) => (
                  <tr key={p.projectId}>
                    <td>
                      <div className="font-medium">{p.projectName}</div>
                    </td>
                    <td className="text-sm text-gray-500">{p.projectId}</td>
                    <td className="text-right text-sm">{p.taskCount}</td>
                    <td className="text-right text-sm">
                      <span>{p.totalHours.toFixed(1)}h</span>
                      <span className="text-gray-400">
                        {" "}/ {p.estimatedHours.toFixed(1)}h
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="modal-action">
          <button onClick={onClose} className="btn">
            {tCommon("close")}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
