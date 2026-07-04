"use client";

import { useTranslations } from "next-intl";
import { User, UserRole } from "@/types/auth";

interface UsersTableProps {
  users: User[];
  onEdit: (user: User) => void;
  onToggleActive: (user: User) => void;
}

export default function UsersTable({ users, onEdit, onToggleActive }: UsersTableProps) {
  const t = useTranslations("admin.users");

  const getRoleBadge = (role: UserRole) => {
    const badges = {
      User: <span className="badge badge-info">{t("roles.user")}</span>,
      PM: <span className="badge badge-success">{t("roles.pm")}</span>,
      GM: <span className="badge badge-primary">{t("roles.gm")}</span>,
      Admin: <span className="badge badge-error">{t("roles.admin")}</span>,
    };
    return badges[role];
  };

  const getStatusBadge = (isActive: boolean) => {
    return isActive ? (
      <span className="badge badge-success gap-1">
        <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
          <circle cx="10" cy="10" r="8" />
        </svg>
        {t("active")}
      </span>
    ) : (
      <span className="badge badge-ghost">{t("inactive")}</span>
    );
  };

  return (
    <div className="overflow-x-auto">
      <table className="table table-zebra w-full">
        <thead>
          <tr>
            <th>{t("table.displayName")}</th>
            <th>{t("table.email")}</th>
            <th>{t("table.role")}</th>
            <th>{t("table.status")}</th>
            <th>{t("table.entraObjectId")}</th>
            <th>{t("table.actions")}</th>
          </tr>
        </thead>
        <tbody>
          {users.length === 0 ? (
            <tr>
              <td colSpan={6} className="text-center py-8 text-gray-500">
                {t("noUsersFound")}
              </td>
            </tr>
          ) : (
            users.map((user) => (
              <tr key={user.id} className="hover">
                <td>
                  <div className="flex items-center gap-3">
                    <div className="avatar placeholder">
                      <div className="bg-neutral text-neutral-content rounded-full w-10">
                        <span className="text-sm">
                          {user.displayName
                            .split(" ")
                            .map((n) => n[0])
                            .join("")
                            .toUpperCase()
                            .slice(0, 2)}
                        </span>
                      </div>
                    </div>
                    <div className="font-semibold">{user.displayName}</div>
                  </div>
                </td>
                <td>
                  <div className="text-sm">{user.upn}</div>
                </td>
                <td>
                  <div className="flex items-center gap-1 flex-wrap">
                    {getRoleBadge(user.role)}
                    {user.canAccessStatistics && (
                      <span className="badge badge-warning badge-sm" title={t("table.statisticsAccess")}>
                        {t("table.statistics")}
                      </span>
                    )}
                    {user.canFinalApproveOvertime && (
                      <span className="badge badge-secondary badge-sm" title={t("table.finalApproverAccess")}>
                        {t("table.finalApprover")}
                      </span>
                    )}
                  </div>
                </td>
                <td>{getStatusBadge(user.isActive)}</td>
                <td>
                  <div className="font-mono text-xs text-gray-500 max-w-xs truncate">
                    {user.entraObjectId || (
                      <span className="italic text-gray-400">Pending first login</span>
                    )}
                  </div>
                </td>
                <td>
                  <div className="flex gap-2">
                    <button
                      onClick={() => onEdit(user)}
                      className="btn btn-ghost btn-sm gap-1"
                      title={t("table.editUser")}
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                        />
                      </svg>
                      {t("table.edit")}
                    </button>
                    <button
                      onClick={() => onToggleActive(user)}
                      className={`btn btn-sm gap-1 ${
                        user.isActive ? "btn-ghost" : "btn-success"
                      }`}
                      title={user.isActive ? t("table.deactivateUser") : t("table.activateUser")}
                    >
                      {user.isActive ? (
                        <>
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636"
                            />
                          </svg>
                          {t("table.deactivate")}
                        </>
                      ) : (
                        <>
                          <svg
                            className="w-4 h-4"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth={2}
                              d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                            />
                          </svg>
                          {t("table.activate")}
                        </>
                      )}
                    </button>
                  </div>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
