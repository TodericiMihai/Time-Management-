"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/lib/auth/AuthContext";
import { User } from "@/types/auth";
import {
  getAllUsers,
  getAllReportingLines,
  createUser,
  updateUser,
  deleteReportingLine,
  bulkCreateReportingLines,
  ReportingLine,
  CreateUserDto,
  UpdateUserDto,
  BulkCreateReportingLineDto,
} from "@/lib/api/admin";
import { projectsApi } from "@/lib/api/projects";
import { ProjectSummary } from "@/types/project";
import UsersTable from "@/components/admin/UsersTable";
import UserModal from "@/components/admin/UserModal";
import ReportingLineModal from "@/components/admin/ReportingLineModal";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import ReportingLinesTable from "@/components/admin/ReportingLinesTable";

type TabType = "users" | "hierarchy";

function AdminPageContent() {
  const { user: authUser, logout } = useAuth();
  const t = useTranslations("admin");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");

  // State
  // Tab navigation state - persisted in sessionStorage to survive theme changes
  const [activeTab, setActiveTabState] = useState<TabType>(() => {
    if (typeof window !== "undefined") {
      const saved = sessionStorage.getItem("admin-active-tab");
      if (saved === "users" || saved === "hierarchy") return saved;
    }
    return "users";
  });
  const setActiveTab = (tab: TabType) => {
    setActiveTabState(tab);
    sessionStorage.setItem("admin-active-tab", tab);
  };
  const [users, setUsers] = useState<User[]>([]);
  const [reportingLines, setReportingLines] = useState<ReportingLine[]>([]);
  const [projects, setProjects] = useState<ProjectSummary[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // User modal state
  const [isUserModalOpen, setIsUserModalOpen] = useState(false);
  const [userModalMode, setUserModalMode] = useState<"create" | "edit">("create");
  const [selectedUser, setSelectedUser] = useState<User | null>(null);

  // Reporting line modal state
  const [isReportingLineModalOpen, setIsReportingLineModalOpen] = useState(false);

  // Search and filter state
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("All");
  const [statusFilter, setStatusFilter] = useState<string>("All");

  // Fetch data
  const fetchData = async () => {
    if (!authUser) return;

    try {
      setIsLoading(true);
      setError(null);

      // Set current user from auth context
      setCurrentUser({
        id: authUser.id,
        entraObjectId: authUser.entraObjectId,
        upn: authUser.upn,
        displayName: authUser.displayName,
        role: authUser.role,
        isActive: authUser.isActive,
        canAccessStatistics: authUser.canAccessStatistics,
        canFinalApproveOvertime: authUser.canFinalApproveOvertime,
      });

      const [usersData, reportingLinesData, projectsData] = await Promise.all([
        getAllUsers(),
        getAllReportingLines(),
        projectsApi.getAllProjectsForAdmin(),
      ]);
      setUsers(usersData);
      setReportingLines(reportingLinesData);
      setProjects(projectsData);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load data");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (authUser) {
      fetchData();
    }
  }, [authUser]);

  // Auto-refresh data when switching to hierarchy tab
  useEffect(() => {
    if (activeTab === "hierarchy") {
      fetchData();
    }
  }, [activeTab]);

  // User management handlers
  const handleCreateUser = () => {
    setUserModalMode("create");
    setSelectedUser(null);
    setIsUserModalOpen(true);
  };

  const handleEditUser = (user: User) => {
    setUserModalMode("edit");
    setSelectedUser(user);
    setIsUserModalOpen(true);
  };

  const handleSaveUser = async (data: CreateUserDto | UpdateUserDto, userId?: number) => {
    try {
      if (userModalMode === "create") {
        await createUser(data as CreateUserDto);
      } else if (userId) {
        await updateUser(userId, data as UpdateUserDto);
      }
      await fetchData();
    } catch (err) {
      throw err;
    }
  };

  const handleToggleActive = async (user: User) => {
    try {
      await updateUser(user.id, { isActive: !user.isActive });
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update user status");
    }
  };


  // Reporting line modal handlers
  const handleCreateReportingLine = () => {
    setIsReportingLineModalOpen(true);
  };

  const handleSaveReportingLine = async (data: BulkCreateReportingLineDto) => {
    try {
      await bulkCreateReportingLines(data);
      await fetchData();
      setIsReportingLineModalOpen(false);
    } catch (err) {
      throw err; // Let modal handle error display
    }
  };

  const handleDeleteReportingLine = async (reportingLineId: number) => {
    try {
      await deleteReportingLine(reportingLineId);
      await fetchData();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to delete reporting line");
    }
  };

  // Filter users based on search and filters
  const getFilteredUsers = (): User[] => {
    return users.filter((user) => {
      // Search filter
      const matchesSearch =
        user.displayName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        user.upn.toLowerCase().includes(searchQuery.toLowerCase());

      // Role filter
      const matchesRole = roleFilter === "All" || user.role === roleFilter;

      // Status filter
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Active" && user.isActive) ||
        (statusFilter === "Inactive" && !user.isActive);

      return matchesSearch && matchesRole && matchesStatus;
    });
  };

  const filteredUsers = getFilteredUsers();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="mt-4 text-gray-600">{t("dashboard.loading")}</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="alert alert-error max-w-md">
          <svg
            className="w-6 h-6"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <h3 className="font-bold">{tErrors("loadingData")}</h3>
            <div className="text-sm">{error}</div>
          </div>
          <button onClick={fetchData} className="btn btn-sm">
            {tCommon("retry")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <div className="bg-base-100 shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16">
                <Image
                  src="/logo.png"
                  alt="Company Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{t("dashboard.title")}</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{t("dashboard.description")}</p>
              </div>
            </div>
            <UserProfileMenu currentUser={currentUser} />
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* Tab Navigation */}
        <div className="tabs tabs-boxed mb-6 bg-base-100 p-1 shadow-md">
          <a
            className={`tab gap-2 ${activeTab === "users" ? "tab-active" : ""}`}
            onClick={() => setActiveTab("users")}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197M13 7a4 4 0 11-8 0 4 4 0 018 0z"
              />
            </svg>
            {t("tabs.usersManagement")}
          </a>
          <a
            className={`tab gap-2 ${activeTab === "hierarchy" ? "tab-active" : ""}`}
            onClick={() => setActiveTab("hierarchy")}
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
            {t("tabs.hierarchyManagement")}
          </a>
        </div>

        {/* Content */}
        {activeTab === "users" ? (
          <div className="space-y-6">
            {/* Users Section Header */}
            <div className="bg-base-100 rounded-lg shadow-md p-6">
                <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                  <div>
                    <h2 className="text-2xl font-bold">{t("users.title")}</h2>
                    <p className="text-sm text-gray-500">
                      {t("users.description")}
                    </p>
                  </div>
                  <button onClick={handleCreateUser} className="btn btn-primary gap-2">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    {t("users.createNewUser")}
                  </button>
                </div>

                {/* Search and Filters */}
                <div className="flex flex-col lg:flex-row gap-4 mt-4">
                  <div className="form-control flex-1">
                    <div className="input-group">
                      <input
                        type="text"
                        placeholder={t("users.searchPlaceholder")}
                        className="input input-bordered w-full"
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                      />
                      <button className="btn btn-square">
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
                            d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                          />
                        </svg>
                      </button>
                    </div>
                  </div>
                  <select
                    className="select select-bordered"
                    value={roleFilter}
                    onChange={(e) => setRoleFilter(e.target.value)}
                  >
                    <option value="All">{t("users.allRoles")}</option>
                    <option value="User">{t("users.roles.user")}</option>
                    <option value="PM">{t("users.roles.pm")}</option>
                    <option value="GM">{t("users.roles.gm")}</option>
                    <option value="Admin">{t("users.roles.admin")}</option>
                  </select>
                  <select
                    className="select select-bordered"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                  >
                    <option value="All">{t("users.allStatus")}</option>
                    <option value="Active">{t("users.active")}</option>
                    <option value="Inactive">{t("users.inactive")}</option>
                  </select>
                </div>

                {/* Stats */}
                <div className="stats stats-vertical lg:stats-horizontal shadow mt-4 w-full">
                  <div className="stat">
                    <div className="stat-title">{t("users.stats.totalUsers")}</div>
                    <div className="stat-value text-primary">{users.length}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">{t("users.stats.activeUsers")}</div>
                    <div className="stat-value text-success">
                      {users.filter((u) => u.isActive).length}
                    </div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">{t("users.stats.generalManagers")}</div>
                    <div className="stat-value">{users.filter((u) => u.role === "GM").length}</div>
                  </div>
                  <div className="stat">
                    <div className="stat-title">{t("users.stats.projectManagers")}</div>
                    <div className="stat-value">{users.filter((u) => u.role === "PM").length}</div>
                  </div>
                </div>
              </div>

            {/* Users Table */}
            <div className="bg-base-100 rounded-lg shadow-md p-6">
              <UsersTable
                users={filteredUsers}
                onEdit={handleEditUser}
                onToggleActive={handleToggleActive}
              />
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Hierarchy Section Header with Make Reporting Line Button */}
            <div className="bg-base-100 rounded-lg shadow-md p-6">
              <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                <div>
                  <h2 className="text-2xl font-bold">{t("hierarchy.title")}</h2>
                  <p className="text-sm text-gray-500">
                    {t("hierarchy.description")}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={fetchData}
                    className="btn btn-outline gap-2"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <span className="loading loading-spinner loading-sm"></span>
                        {t("hierarchy.refreshing")}
                      </>
                    ) : (
                      <>
                        <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"
                          />
                        </svg>
                        {t("hierarchy.refreshData")}
                      </>
                    )}
                  </button>
                  <button
                    onClick={handleCreateReportingLine}
                    className="btn btn-primary gap-2"
                  >
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    {t("hierarchy.makeReportingLine")}
                  </button>
                </div>
              </div>
            </div>

            {/* Reporting Lines Table */}
            <div className="bg-base-100 rounded-lg shadow-md p-6">
              <ReportingLinesTable
                reportingLines={reportingLines}
                projects={projects}
                onDelete={handleDeleteReportingLine}
              />
            </div>
          </div>
        )}

        {/* User Modal */}
        <UserModal
          isOpen={isUserModalOpen}
          onClose={() => setIsUserModalOpen(false)}
          onSave={handleSaveUser}
          mode={userModalMode}
          user={selectedUser}
        />

        {/* Reporting Line Modal */}
        <ReportingLineModal
          isOpen={isReportingLineModalOpen}
          onClose={() => setIsReportingLineModalOpen(false)}
          onSave={handleSaveReportingLine}
          mode="create"
          users={users}
          projects={projects}
          reportingLine={null}
        />
      </div>
    </div>
  );
}

export default function AdminPage() {
  return (
    <ProtectedRoute allowedRoles={["Admin"]}>
      <AdminPageContent />
    </ProtectedRoute>
  );
}
