"use client";

import { useState, useEffect } from "react";
import { useTranslations } from "next-intl";
import { Project, ProjectTeamMember } from "@/types/project";
import { projectsApi } from "@/lib/api/projects";
import { getUsers, User } from "@/lib/api/users";

interface ProjectTeamModalProps {
  isOpen: boolean;
  project: Project | null;
  currentUserId: number;
  onClose: () => void;
  onTeamUpdated?: () => void;
}

export default function ProjectTeamModal({
  isOpen,
  project,
  currentUserId,
  onClose,
  onTeamUpdated,
}: ProjectTeamModalProps) {
  const t = useTranslations("pm.projectTeam");
  const tCommon = useTranslations("common");

  const [teamMembers, setTeamMembers] = useState<ProjectTeamMember[]>([]);
  const [availableUsers, setAvailableUsers] = useState<User[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdding, setIsAdding] = useState(false);
  const [removingUserId, setRemovingUserId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (isOpen && project) {
      loadData();
      setSelectedUserIds([]);
      setSearchQuery("");
    }
  }, [isOpen, project]);

  const loadData = async () => {
    if (!project) return;

    setIsLoading(true);
    setError(null);

    try {
      const [team, users] = await Promise.all([
        projectsApi.getProjectTeam(project.projectCode),
        getUsers(),
      ]);

      setTeamMembers(team);

      // Filter out users already in the team and the project manager
      const teamUserIds = new Set(team.map((m) => m.userId));
      const filtered = users.filter(
        (u) => !teamUserIds.has(u.id) && u.id !== project.projectManagerId
      );
      setAvailableUsers(filtered);
    } catch (err) {
      console.error("Failed to load team data:", err);
      setError(t("errors.failedToLoad"));
    } finally {
      setIsLoading(false);
    }
  };

  const handleAddMembers = async () => {
    if (!project || selectedUserIds.length === 0) return;

    setIsAdding(true);
    setError(null);

    try {
      // Add all selected users in parallel
      const assignPromises = selectedUserIds.map((userId) =>
        projectsApi.assignUserToProject(
          project.projectCode,
          { userId },
          currentUserId
        ).catch((err) => {
          console.error(`Failed to assign user ${userId}:`, err);
          return null;
        })
      );
      await Promise.all(assignPromises);

      setSelectedUserIds([]);
      await loadData();
      onTeamUpdated?.();
    } catch (err) {
      console.error("Failed to add team members:", err);
      setError(t("errors.failedToAdd"));
    } finally {
      setIsAdding(false);
    }
  };

  const handleRemoveMember = async (userId: number) => {
    if (!project) return;

    setRemovingUserId(userId);
    setError(null);

    try {
      await projectsApi.removeUserFromProject(project.projectCode, userId);
      await loadData();
      onTeamUpdated?.();
    } catch (err) {
      console.error("Failed to remove team member:", err);
      setError(t("errors.failedToRemove"));
    } finally {
      setRemovingUserId(null);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, "0");
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const year = date.getFullYear();
    return `${day}/${month}/${year}`;
  };

  const filteredAvailableUsers = availableUsers.filter((user) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    const displayName = user.displayName?.toLowerCase() || "";
    const email = user.email?.toLowerCase() || "";
    return displayName.includes(query) || email.includes(query);
  });

  const toggleUserSelection = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId)
        ? prev.filter((id) => id !== userId)
        : [...prev, userId]
    );
  };

  const selectAllFiltered = () => {
    const filteredIds = filteredAvailableUsers.map((u) => u.id);
    setSelectedUserIds((prev) => {
      const newSelection = new Set(prev);
      filteredIds.forEach((id) => newSelection.add(id));
      return Array.from(newSelection);
    });
  };

  const deselectAllFiltered = () => {
    const filteredIds = new Set(filteredAvailableUsers.map((u) => u.id));
    setSelectedUserIds((prev) => prev.filter((id) => !filteredIds.has(id)));
  };

  if (!isOpen || !project) return null;

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true">
      <div className="modal-box max-w-5xl max-h-[90vh]">
        <div className="flex justify-between items-start mb-6">
          <div>
            <h3 className="font-bold text-2xl">{t("title")}</h3>
            <p className="text-gray-500 mt-1">
              {project.projectCode} - {project.projectDescription}
            </p>
          </div>
          <button
            onClick={onClose}
            className="btn btn-sm btn-circle btn-ghost"
            aria-label="Close"
          >
            ✕
          </button>
        </div>

        {error && (
          <div className="alert alert-error mb-4">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              className="stroke-current shrink-0 h-6 w-6"
              fill="none"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth="2"
                d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{error}</span>
          </div>
        )}

        {/* Project Manager Info */}
        <div className="bg-base-200 rounded-lg p-4 mb-6">
          <div className="flex items-center gap-3">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-10">
                <span className="text-lg">
                  {project.projectManagerName?.charAt(0) || "?"}
                </span>
              </div>
            </div>
            <div>
              <p className="font-semibold">{project.projectManagerName || "-"}</p>
              <p className="text-sm text-gray-500">{t("projectManager")}</p>
            </div>
          </div>
        </div>

        {/* Add Team Members Section - Multi-select */}
        <div className="bg-base-200 rounded-lg p-4 mb-6">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-semibold text-lg">{t("addMember")}</h4>
            <span className="text-sm text-gray-500">
              {selectedUserIds.length} {t("selected")}
            </span>
          </div>

          {/* Search and Select/Deselect All */}
          <div className="flex gap-2 mb-3">
            <input
              type="text"
              placeholder={t("searchUsers")}
              className="input input-bordered input-sm flex-1"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              disabled={isLoading}
            />
            <button
              type="button"
              onClick={selectAllFiltered}
              className="btn btn-ghost btn-sm"
              disabled={isLoading || filteredAvailableUsers.length === 0}
            >
              {t("selectAll")}
            </button>
            <button
              type="button"
              onClick={deselectAllFiltered}
              className="btn btn-ghost btn-sm"
              disabled={isLoading || selectedUserIds.length === 0}
            >
              {t("deselectAll")}
            </button>
          </div>

          {/* User List with Checkboxes */}
          <div className="max-h-48 overflow-y-auto space-y-1 mb-3">
            {isLoading ? (
              <div className="flex justify-center py-4">
                <span className="loading loading-spinner loading-sm"></span>
              </div>
            ) : filteredAvailableUsers.length === 0 ? (
              <p className="text-sm text-gray-500 text-center py-2">
                {availableUsers.length === 0 ? t("noUsersAvailable") : t("noMatchingUsers")}
              </p>
            ) : (
              filteredAvailableUsers.map((user) => (
                <label
                  key={user.id}
                  className="flex items-center gap-3 p-2 hover:bg-base-300 rounded cursor-pointer"
                >
                  <input
                    type="checkbox"
                    className="checkbox checkbox-sm checkbox-primary"
                    checked={selectedUserIds.includes(user.id)}
                    onChange={() => toggleUserSelection(user.id)}
                    disabled={isAdding}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{user.displayName}</p>
                    <p className="text-xs text-gray-500 truncate">{user.email}</p>
                  </div>
                  <span className="badge badge-ghost badge-sm">{user.role}</span>
                </label>
              ))
            )}
          </div>

          {/* Add Selected Button */}
          <button
            onClick={handleAddMembers}
            disabled={selectedUserIds.length === 0 || isAdding}
            className="btn btn-primary w-full"
          >
            {isAdding ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t("adding")}
              </>
            ) : (
              <>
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
                    d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                  />
                </svg>
                {t("addSelected")} ({selectedUserIds.length})
              </>
            )}
          </button>
        </div>

        {/* Team Members List */}
        <div className="bg-base-200 rounded-lg p-4">
          <h4 className="font-semibold text-lg mb-3">
            {t("teamMembers")} ({teamMembers.length})
          </h4>

          {isLoading ? (
            <div className="flex justify-center py-8">
              <span className="loading loading-spinner loading-lg"></span>
            </div>
          ) : teamMembers.length === 0 ? (
            <p className="text-gray-500 text-center py-4">{t("noTeamMembers")}</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="table table-zebra">
                <thead>
                  <tr>
                    <th>{t("name")}</th>
                    <th>{t("email")}</th>
                    <th>{t("role")}</th>
                    <th>{t("assignedAt")}</th>
                    <th>{t("assignedBy")}</th>
                    <th className="text-right">{tCommon("actions")}</th>
                  </tr>
                </thead>
                <tbody>
                  {teamMembers.map((member) => (
                    <tr key={member.userId}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div className="avatar placeholder">
                            <div className="bg-neutral text-neutral-content rounded-full w-8">
                              <span>{member.displayName.charAt(0)}</span>
                            </div>
                          </div>
                          {member.displayName}
                        </div>
                      </td>
                      <td className="text-sm">{member.email}</td>
                      <td>
                        <span className="badge badge-ghost">{member.role}</span>
                      </td>
                      <td className="text-sm">{formatDate(member.assignedAt)}</td>
                      <td className="text-sm">{member.assignedBy}</td>
                      <td className="text-right">
                        <button
                          onClick={() => handleRemoveMember(member.userId)}
                          disabled={removingUserId === member.userId}
                          className="btn btn-ghost btn-sm text-error"
                          title={t("remove")}
                        >
                          {removingUserId === member.userId ? (
                            <span className="loading loading-spinner loading-xs"></span>
                          ) : (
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
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                          )}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Actions */}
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
