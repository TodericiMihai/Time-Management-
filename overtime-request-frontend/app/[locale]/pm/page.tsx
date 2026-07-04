"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useTranslations } from "next-intl";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/lib/auth/AuthContext";
import PendingApprovalsTable from "@/components/pm/PendingApprovalsTable";
import HistoryTable from "@/components/pm/HistoryTable";
import ApprovalModal from "@/components/pm/ApprovalModal";
import RoleTabs from "@/components/common/RoleTabs";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import MyTimeTrackingSection from "@/components/time-tracking/MyTimeTrackingSection";
import TeamTimeTrackingSection from "@/components/time-tracking/TeamTimeTrackingSection";
import CreateTaskModal from "@/components/time-tracking/CreateTaskModal";
import LogTimeModal from "@/components/time-tracking/LogTimeModal";
import TaskDetailsModal from "@/components/time-tracking/TaskDetailsModal";
import TaskTimeEntriesModal from "@/components/time-tracking/TaskTimeEntriesModal";
import EditTaskModal from "@/components/time-tracking/EditTaskModal";
import { OvertimeRequest } from "@/types/overtime-request";
import { Project, CreateProjectInput, UpdateProjectInput } from "@/types/project";
import {
  getPendingApprovals,
  getPMHistory,
} from "@/lib/api/pm";
import { getUserById, User } from "@/lib/api/users";
import { projectsApi } from "@/lib/api/projects";
import ProjectsTable from "@/components/pm/ProjectsTable";
import CreateProjectModal from "@/components/pm/CreateProjectModal";
import EditProjectModal from "@/components/pm/EditProjectModal";
import ProjectDetailsModal from "@/components/pm/ProjectDetailsModal";
import ProjectTeamModal from "@/components/pm/ProjectTeamModal";
import AssignTaskModal from "@/components/pm/AssignTaskModal";
import ProjectTasksModal from "@/components/pm/ProjectTasksModal";
import WorkloadSection from "@/components/workload/WorkloadSection";
import { ReportsSection } from "@/components/gm/reports";
import GanttSection from "@/components/gantt/GanttSection";
import {
  getTeamTasks,
  getAllTeamTasks,
  getTeamTaskStatistics,
  getAllTeamStatistics,
  getUserTasks,
  getUserTaskStatistics,
  createTask,
  createTimeEntry,
  archiveTask,
  unarchiveTask,
} from "@/lib/api/time-tracking";
import {
  TaskSummary,
  TimeTrackingStats,
  Task,
  CreateTaskInput,
  CreateTimeEntryInput
} from "@/types/time-tracking";

function PMPageContent() {
  const { user: authUser, logout } = useAuth();
  const t = useTranslations("pm");
  const tCommon = useTranslations("common");
  const tErrors = useTranslations("errors");
  const tTabs = useTranslations("employee.tabs");
  const tGantt = useTranslations("gantt");

  // Tab navigation state - persisted in sessionStorage to survive theme changes
  const [activeTab, setActiveTabState] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("pm-active-tab") || "my-projects";
    }
    return "my-projects";
  });
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    sessionStorage.setItem("pm-active-tab", tab);
  };

  // Overtime state
  const [pendingRequests, setPendingRequests] = useState<OvertimeRequest[]>([]);
  const [historyRequests, setHistoryRequests] = useState<OvertimeRequest[]>([]);
  const [selectedRequest, setSelectedRequest] = useState<OvertimeRequest | null>(null);
  const [modalMode, setModalMode] = useState<"approve" | "deny" | "view">("view");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pendingSearchQuery, setPendingSearchQuery] = useState("");
  const [historySearchQuery, setHistorySearchQuery] = useState("");
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Pagination state for pending approvals
  const [pendingCurrentPage, setPendingCurrentPage] = useState(1);
  const [pendingTotalPages, setPendingTotalPages] = useState(1);
  const [pendingTotalCount, setPendingTotalCount] = useState(0);
  const pendingPageSize = 5;

  // Pagination state for overtime history
  const [historyCurrentPage, setHistoryCurrentPage] = useState(1);
  const [historyTotalPages, setHistoryTotalPages] = useState(1);
  const [historyTotalCount, setHistoryTotalCount] = useState(0);
  const historyPageSize = 10;

  // Personal time tracking state (My Time Tracking)
  const [myStats, setMyStats] = useState<TimeTrackingStats>({
    totalTasks: 0,
    activeTasks: 0,
    archivedTasks: 0,
    totalProjects: 0,
    totalEstimatedHours: 0,
    totalActualHours: 0,
    totalHoursToday: 0,
    totalHoursThisWeek: 0,
    totalHoursThisMonth: 0,
    activeEstimatedHours: 0,
    activeActualHours: 0,
    archivedEstimatedHours: 0,
    archivedActualHours: 0,
    teamMemberCount: 0,
    teamMembers: [],
    projectBreakdown: [],
  });
  const [myTasks, setMyTasks] = useState<TaskSummary[]>([]);
  const [myTasksCurrentPage, setMyTasksCurrentPage] = useState(1);
  const [myTasksTotalPages, setMyTasksTotalPages] = useState(1);
  const [myTasksTotalCount, setMyTasksTotalCount] = useState(0);
  const [myShowArchived, setMyShowArchived] = useState(false);
  const [myProjectFilter, setMyProjectFilter] = useState<string>("");
  const [myTaskSearchQuery, setMyTaskSearchQuery] = useState("");

  // Team time tracking state (Team Time Tracking)
  const [teamTasks, setTeamTasks] = useState<TaskSummary[]>([]);
  const [teamTasksCurrentPage, setTeamTasksCurrentPage] = useState(1);
  const [teamTasksTotalPages, setTeamTasksTotalPages] = useState(1);
  const [teamTasksTotalCount, setTeamTasksTotalCount] = useState(0);
  const tasksPageSize = 10;
  const [teamShowArchived, setTeamShowArchived] = useState(false);
  const [teamProjectFilter, setTeamProjectFilter] = useState<string>("");
  const [teamEmployeeFilter, setTeamEmployeeFilter] = useState<string>("");
  const [teamTaskSearchQuery, setTeamTaskSearchQuery] = useState("");
  // Debounced version sent to the backend so search hits all pages, not just the current one.
  const [teamTaskSearchDebounced, setTeamTaskSearchDebounced] = useState("");
  const [teamProjectStats, setTeamProjectStats] = useState<TimeTrackingStats | null>(null);

  // Time tracking modals
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isLogTimeModalOpen, setIsLogTimeModalOpen] = useState(false);
  const [isTaskDetailsModalOpen, setIsTaskDetailsModalOpen] = useState(false);
  const [isEditTaskModalOpen, setIsEditTaskModalOpen] = useState(false);
  const [selectedTask, setSelectedTask] = useState<Task | null>(null);
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState<TaskSummary | null>(null);
  const [selectedTaskForTimeLog, setSelectedTaskForTimeLog] = useState<{
    id: number;
    name: string;
    startDate: string;
    endDate: string;
  } | null>(null);
  const [selectedTaskForTimeEntries, setSelectedTaskForTimeEntries] = useState<TaskSummary | null>(null);

  // Projects state (My Projects tab)
  const [projects, setProjects] = useState<Project[]>([]);
  const [projectsLoading, setProjectsLoading] = useState(false);
  const [selectedProject, setSelectedProject] = useState<Project | null>(null);
  const [isCreateProjectModalOpen, setIsCreateProjectModalOpen] = useState(false);
  const [isEditProjectModalOpen, setIsEditProjectModalOpen] = useState(false);
  const [isProjectDetailsModalOpen, setIsProjectDetailsModalOpen] = useState(false);
  const [isProjectTeamModalOpen, setIsProjectTeamModalOpen] = useState(false);
  const [isAssignTaskModalOpen, setIsAssignTaskModalOpen] = useState(false);
  const [isProjectTasksModalOpen, setIsProjectTasksModalOpen] = useState(false);
  const [projectsSearchQuery, setProjectsSearchQuery] = useState("");
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);

  // Projects pagination state
  const [projectsCurrentPage, setProjectsCurrentPage] = useState(1);
  const [projectsPageSize, setProjectsPageSize] = useState(10);

  // Initial load: get user from auth context
  useEffect(() => {
    const initializeData = async () => {
      if (!authUser) return;

      try {
        setIsLoading(true);
        setError(null);

        const user = await getUserById(authUser.id);
        setCurrentUser(user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load data");
      } finally {
        setIsLoading(false);
      }
    };

    initializeData();
  }, [authUser]);

  // Fetch pending approvals with pagination and server-side search
  useEffect(() => {
    if (!currentUser || activeTab !== "overtime") return;

    const fetchPendingData = async () => {
      try {
        const pendingParams: { pageNumber: number; pageSize: number; search?: string } = {
          pageNumber: pendingCurrentPage,
          pageSize: pendingPageSize,
        };

        if (pendingSearchQuery) {
          pendingParams.search = pendingSearchQuery;
        }

        const pendingResult = await getPendingApprovals(currentUser.id, pendingParams);

        setPendingRequests(pendingResult.data);
        setPendingTotalPages(pendingResult.pagination.totalPages);
        setPendingTotalCount(pendingResult.pagination.totalCount);
      } catch (err) {
        console.error("Data fetch error:", err);
      }
    };

    const debounceTimer = setTimeout(fetchPendingData, pendingSearchQuery ? 300 : 0);
    return () => clearTimeout(debounceTimer);
  }, [currentUser, activeTab, pendingCurrentPage, pendingSearchQuery]);

  // Fetch overtime history when user is loaded or pagination/filter/search changes
  useEffect(() => {
    if (!currentUser || activeTab !== "overtime") return;

    const fetchHistoryData = async () => {
      try {
        const historyParams: any = {
          pageNumber: historyCurrentPage,
          pageSize: historyPageSize,
        };

        if (filterStatus !== "all") {
          historyParams.status = filterStatus;
        }

        if (historySearchQuery) {
          historyParams.search = historySearchQuery;
        }

        const historyResult = await getPMHistory(currentUser.id, historyParams);

        setHistoryRequests(historyResult.data);
        setHistoryTotalPages(historyResult.pagination.totalPages);
        setHistoryTotalCount(historyResult.pagination.totalCount);
      } catch (err) {
        console.error("Data fetch error:", err);
      }
    };

    const debounceTimer = setTimeout(fetchHistoryData, historySearchQuery ? 300 : 0);
    return () => clearTimeout(debounceTimer);
  }, [currentUser, activeTab, historyCurrentPage, filterStatus, historySearchQuery]);

  // Fetch personal time tracking data (My Time Tracking)
  useEffect(() => {
    if (!currentUser || activeTab !== "time-tracker") return;

    const fetchMyTimeTrackingData = async () => {
      try {
        const tasksParams: any = {
          pageNumber: myTasksCurrentPage,
          pageSize: tasksPageSize,
          isArchived: myShowArchived,
        };

        if (myProjectFilter) {
          tasksParams.projectId = myProjectFilter;
        }

        const [statsResult, tasksResult] = await Promise.all([
          getUserTaskStatistics(currentUser.id),
          getUserTasks(currentUser.id, tasksParams),
        ]);

        setMyStats(statsResult);
        setMyTasks(tasksResult.data);
        setMyTasksTotalPages(tasksResult.pagination.totalPages);
        setMyTasksTotalCount(tasksResult.pagination.totalCount);
      } catch (err) {
        console.error("Data fetch error:", err);
      }
    };

    fetchMyTimeTrackingData();
  }, [currentUser, activeTab, myTasksCurrentPage, myShowArchived, myProjectFilter]);

  // Debounce the search query so we don't fire a request on every keystroke.
  // Reset to page 1 whenever the search text changes — otherwise a stale page
  // number from a previous, unfiltered list could land us on an empty page.
  useEffect(() => {
    const timer = setTimeout(() => {
      setTeamTaskSearchDebounced(teamTaskSearchQuery);
      setTeamTasksCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [teamTaskSearchQuery]);

  // Fetch team time tracking data (Team Time Tracking)
  useEffect(() => {
    if (!currentUser || activeTab !== "time-tracker") return;

    const fetchTeamTimeTrackingData = async () => {
      try {
        const tasksParams: any = {
          pageNumber: teamTasksCurrentPage,
          pageSize: tasksPageSize,
          isArchived: teamShowArchived,
        };

        if (teamProjectFilter) {
          tasksParams.projectId = teamProjectFilter;
        }
        if (teamEmployeeFilter) {
          tasksParams.userId = parseInt(teamEmployeeFilter);
        }
        if (teamTaskSearchDebounced) {
          tasksParams.searchQuery = teamTaskSearchDebounced;
        }

        // GM/Admin see ALL tasks across all projects, PM sees only managed projects' tasks
        const tasksResult = currentUser.role === "PM"
          ? await getTeamTasks(currentUser.id, tasksParams)
          : await getAllTeamTasks(tasksParams);

        setTeamTasks(tasksResult.data);
        setTeamTasksTotalPages(tasksResult.pagination.totalPages);
        setTeamTasksTotalCount(tasksResult.pagination.totalCount);
      } catch (err) {
        console.error("Data fetch error:", err);
      }
    };

    fetchTeamTimeTrackingData();
  }, [currentUser, activeTab, teamTasksCurrentPage, teamShowArchived, teamProjectFilter, teamEmployeeFilter, teamTaskSearchDebounced]);

  // Fetch team project statistics (independent of pagination and showArchived)
  useEffect(() => {
    if (!currentUser || activeTab !== "time-tracker") return;

    const fetchTeamProjectStats = async () => {
      try {
        const filters: { projectId?: string; userId?: number } = {};
        if (teamProjectFilter) filters.projectId = teamProjectFilter;
        if (teamEmployeeFilter) filters.userId = parseInt(teamEmployeeFilter);

        const stats = currentUser.role === "PM"
          ? await getTeamTaskStatistics(currentUser.id, filters)
          : await getAllTeamStatistics(filters);

        setTeamProjectStats(stats);
      } catch {
        setTeamProjectStats(null);
      }
    };

    fetchTeamProjectStats();
  }, [currentUser, activeTab, teamProjectFilter, teamEmployeeFilter]);

  // Fetch projects data when user is loaded or tab changes to my-projects
  useEffect(() => {
    if (!currentUser || activeTab !== "my-projects") return;

    const fetchProjectsData = async () => {
      try {
        setProjectsLoading(true);

        // PM sees only managed projects, Admin/GM see all
        let projectsList: Project[];
        if (currentUser.role === "PM") {
          projectsList = await projectsApi.getManagedProjects(currentUser.id, showArchivedProjects);
        } else {
          // Admin and GM see all projects - use optimized single-call endpoint
          projectsList = await projectsApi.getAllProjectsWithDetails(showArchivedProjects);
        }

        setProjects(projectsList);
      } catch (err) {
        console.error("Failed to fetch projects:", err);
      } finally {
        setProjectsLoading(false);
      }
    };

    fetchProjectsData();
  }, [currentUser, activeTab, showArchivedProjects]);

  // Refetch projects helper
  const refetchProjects = async () => {
    if (!currentUser) return;

    try {
      setProjectsLoading(true);
      let projectsList: Project[];
      if (currentUser.role === "PM") {
        projectsList = await projectsApi.getManagedProjects(currentUser.id, showArchivedProjects);
      } else {
        // Admin and GM see all projects - use optimized single-call endpoint
        projectsList = await projectsApi.getAllProjectsWithDetails(showArchivedProjects);
      }
      setProjects(projectsList);
    } catch (err) {
      console.error("Failed to refetch projects:", err);
    } finally {
      setProjectsLoading(false);
    }
  };

  const handleApprove = (request: OvertimeRequest) => {
    setSelectedRequest(request);
    setModalMode("approve");
    setIsModalOpen(true);
  };

  const handleDeny = (request: OvertimeRequest) => {
    setSelectedRequest(request);
    setModalMode("deny");
    setIsModalOpen(true);
  };

  const handleViewDetails = (request: OvertimeRequest) => {
    setSelectedRequest(request);
    setModalMode("view");
    setIsModalOpen(true);
  };

  const handleModalClose = () => {
    setIsModalOpen(false);
    setSelectedRequest(null);
  };

  const handleSuccess = async () => {
    // Refresh stats and pending approvals
    if (!currentUser) return;

    try {
      const pendingParams: { pageNumber: number; pageSize: number; search?: string } = {
        pageNumber: pendingCurrentPage,
        pageSize: pendingPageSize,
      };

      if (pendingSearchQuery) {
        pendingParams.search = pendingSearchQuery;
      }

      const pendingResult = await getPendingApprovals(currentUser.id, pendingParams);

      setPendingRequests(pendingResult.data);
      setPendingTotalPages(pendingResult.pagination.totalPages);
      setPendingTotalCount(pendingResult.pagination.totalCount);

      // Trigger history refresh by resetting to page 1
      setHistoryCurrentPage(1);
    } catch (err) {
      console.error("Data fetch error:", err);
    }
  };

  const handlePendingSearchChange = (query: string) => {
    setPendingSearchQuery(query);
    setPendingCurrentPage(1); // Reset to page 1 when search changes
  };

  const handlePendingPageChange = (newPage: number) => {
    setPendingCurrentPage(newPage);
  };

  const handleHistorySearchChange = (query: string) => {
    setHistorySearchQuery(query);
    setHistoryCurrentPage(1); // Reset to page 1 when search changes
  };

  const handleStatusFilterChange = (newStatus: string) => {
    setFilterStatus(newStatus);
    setHistoryCurrentPage(1); // Reset to page 1 when filter changes
  };

  const handleHistoryPageChange = (newPage: number) => {
    setHistoryCurrentPage(newPage);
  };

  // Projects pagination handlers
  const handleProjectsPageChange = (page: number) => {
    setProjectsCurrentPage(page);
  };

  const handleProjectsPageSizeChange = (size: number) => {
    setProjectsPageSize(size);
    setProjectsCurrentPage(1); // Reset to first page when changing page size
  };

  const fetchData = async () => {
    // Retry function - triggers initial data load
    if (!currentUser) {
      window.location.reload();
      return;
    }

    try {
      if (activeTab === "overtime") {
        const pendingParams: { pageNumber: number; pageSize: number; search?: string } = {
          pageNumber: 1,
          pageSize: pendingPageSize,
        };

        if (pendingSearchQuery) {
          pendingParams.search = pendingSearchQuery;
        }

        const pendingResult = await getPendingApprovals(currentUser.id, pendingParams);

        setPendingRequests(pendingResult.data);
        setPendingTotalPages(pendingResult.pagination.totalPages);
        setPendingTotalCount(pendingResult.pagination.totalCount);
        setPendingCurrentPage(1);
        setHistoryCurrentPage(1);
      } else if (activeTab === "time-tracker") {
        // Refresh both personal and team data
        const myTasksParams: any = {
          pageNumber: 1,
          pageSize: tasksPageSize,
          isArchived: myShowArchived,
        };

        if (myProjectFilter) {
          myTasksParams.projectId = myProjectFilter;
        }

        const teamTasksParams: any = {
          pageNumber: 1,
          pageSize: tasksPageSize,
          isArchived: teamShowArchived,
        };

        if (teamProjectFilter) {
          teamTasksParams.projectId = teamProjectFilter;
        }
        if (teamEmployeeFilter) {
          teamTasksParams.userId = parseInt(teamEmployeeFilter);
        }

        // GM/Admin see ALL tasks across all projects, PM sees only managed projects' tasks
        const teamTasksPromise = currentUser.role === "PM"
          ? getTeamTasks(currentUser.id, teamTasksParams)
          : getAllTeamTasks(teamTasksParams);

        const [myStatsResult, myTasksResult, teamTasksResult] = await Promise.all([
          getUserTaskStatistics(currentUser.id),
          getUserTasks(currentUser.id, myTasksParams),
          teamTasksPromise,
        ]);

        setMyStats(myStatsResult);
        setMyTasks(myTasksResult.data);
        setMyTasksTotalPages(myTasksResult.pagination.totalPages);
        setMyTasksTotalCount(myTasksResult.pagination.totalCount);
        setMyTasksCurrentPage(1);

        setTeamTasks(teamTasksResult.data);
        setTeamTasksTotalPages(teamTasksResult.pagination.totalPages);
        setTeamTasksTotalCount(teamTasksResult.pagination.totalCount);
        setTeamTasksCurrentPage(1);
      }
    } catch (err) {
      console.error("Data fetch error:", err);
    }
  };

  // Time tracking handlers
  const handleCreateTask = async (data: CreateTaskInput) => {
    if (!currentUser) return;
    await createTask(currentUser.id, data);
    await fetchData();
  };

  const handleLogTime = async (data: CreateTimeEntryInput) => {
    if (!currentUser) return;
    await createTimeEntry(data);
    await fetchData();
  };

  const handleTaskClick = async (task: TaskSummary) => {
    setSelectedTaskForTimeEntries(task);
  };

  const handleArchiveClick = async (taskId: number) => {
    if (!currentUser) return;

    const task = myTasks.find((t) => t.id === taskId) || teamTasks.find((t) => t.id === taskId);
    if (!task) return;

    try {
      if (task.isArchived) {
        await unarchiveTask(taskId, currentUser.id);
      } else {
        await archiveTask(taskId, currentUser.id);
      }
      await fetchData();
    } catch (err) {
      alert(tErrors("failedToArchive"));
    }
  };

  const handleLogTimeClick = (taskId: number) => {
    // Check both personal and team tasks
    const task = myTasks.find((t) => t.id === taskId) || teamTasks.find((t) => t.id === taskId);
    if (task) {
      setSelectedTaskForTimeLog({
        id: task.id,
        name: task.taskName,
        startDate: task.startDate,
        endDate: task.endDate
      });
      setIsLogTimeModalOpen(true);
    }
  };

  const handleEditTask = (task: TaskSummary) => {
    setSelectedTaskForEdit(task);
    setIsEditTaskModalOpen(true);
  };

  // Project handlers
  const handleCreateProject = async (data: CreateProjectInput) => {
    await projectsApi.createProject(data);
    await refetchProjects();
  };

  const handleUpdateProject = async (code: string, data: UpdateProjectInput) => {
    await projectsApi.updateProject(code, data);
    await refetchProjects();
  };

  const handleArchiveProject = async (projectCode: string) => {
    await projectsApi.deleteProject(projectCode);
    await refetchProjects();
  };

  const handleRestoreProject = async (projectCode: string) => {
    await projectsApi.restoreProject(projectCode);
    await refetchProjects();
  };

  const handleViewProjectDetails = (project: Project) => {
    setSelectedProject(project);
    setIsProjectDetailsModalOpen(true);
  };

  const handleEditProject = (project: Project) => {
    setSelectedProject(project);
    setIsEditProjectModalOpen(true);
  };

  const handleEditFromDetails = () => {
    setIsProjectDetailsModalOpen(false);
    setIsEditProjectModalOpen(true);
  };

  const handleManageTeam = (project: Project) => {
    setSelectedProject(project);
    setIsProjectTeamModalOpen(true);
  };

  const handleAssignTask = (project: Project) => {
    setSelectedProject(project);
    setIsAssignTaskModalOpen(true);
  };

  const handleViewTasks = (project: Project) => {
    setSelectedProject(project);
    setIsProjectTasksModalOpen(true);
  };

  // Filter projects based on search and archived toggle
  const filteredProjects = projects.filter((project) => {
    const matchesSearch =
      projectsSearchQuery === "" ||
      project.projectCode.toLowerCase().includes(projectsSearchQuery.toLowerCase()) ||
      project.projectDescription.toLowerCase().includes(projectsSearchQuery.toLowerCase()) ||
      (project.projectManagerName?.toLowerCase().includes(projectsSearchQuery.toLowerCase()) ?? false);

    const matchesArchived = showArchivedProjects ? project.isArchived : !project.isArchived;

    return matchesSearch && matchesArchived;
  });

  // Paginate filtered projects (client-side pagination)
  const projectsTotalCount = filteredProjects.length;
  const projectsTotalPages = Math.ceil(projectsTotalCount / projectsPageSize) || 1;
  const paginatedProjects = filteredProjects.slice(
    (projectsCurrentPage - 1) * projectsPageSize,
    projectsCurrentPage * projectsPageSize
  );

  // Note: Task filtering is now handled within the section components

  // Authorization: Determine permissions based on role
  // - All roles (PM, GM, Admin) can create projects
  // - All roles can edit projects they can see (PM sees only managed, Admin/GM see all)
  // - All roles (PM, GM, Admin) can archive/restore projects
  const canCreateProject = ["PM", "GM", "Admin"].includes(currentUser?.role || "");
  const canEditProject = ["PM", "GM", "Admin"].includes(currentUser?.role || "");
  const canArchiveProject = ["PM", "GM", "Admin"].includes(currentUser?.role || "");

  // Define tabs - my-projects is first
  const tabs = [
    { id: "my-projects", label: t("tabs.myProjects") },
    { id: "time-tracker", label: tTabs("timeTracker") },
    { id: "workload", label: t("tabs.workload") },
    { id: "overtime", label: tTabs("overtimeRequests") },
    ...(currentUser?.canAccessStatistics ? [{ id: "reports", label: tCommon('reports') }] : []),
    { id: "gantt", label: tGantt("title") },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="mt-4 text-gray-600">{tCommon("loading")}</p>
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
            {tErrors("retry")}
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
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  {activeTab === "overtime"
                    ? t("dashboard.description")
                    : t("dashboard.descriptionTimeTracker")}
                </p>
              </div>
            </div>
            <UserProfileMenu currentUser={currentUser} />
          </div>
        </div>
      </div>

      {/* Tab Navigation */}
      <div className="bg-base-100">
        <div className="container mx-auto px-4">
          <RoleTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {/* My Projects Tab Content */}
        {activeTab === "my-projects" && (
          <div className="bg-base-100 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                {currentUser?.role === "PM"
                  ? t("projects.title")
                  : t("projects.titleAllProjects")}
              </h2>
              {canCreateProject && (
                <button
                  onClick={() => setIsCreateProjectModalOpen(true)}
                  className="btn btn-primary gap-2"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                  </svg>
                  {t("projects.addProject")}
                </button>
              )}
            </div>

            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <div className="form-control flex-1">
                <input
                  type="text"
                  placeholder={t("projects.searchPlaceholder")}
                  className="input input-bordered w-full"
                  value={projectsSearchQuery}
                  onChange={(e) => {
                    setProjectsSearchQuery(e.target.value);
                    setProjectsCurrentPage(1);
                  }}
                />
              </div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  className="toggle toggle-primary"
                  checked={showArchivedProjects}
                  onChange={(e) => {
                    setShowArchivedProjects(e.target.checked);
                    setProjectsCurrentPage(1);
                  }}
                />
                <span className="label-text">{t("projects.showArchived")}</span>
              </label>
            </div>

            {/* Projects Table */}
            {projectsLoading ? (
              <div className="flex justify-center py-12">
                <span className="loading loading-spinner loading-lg text-primary"></span>
              </div>
            ) : (
              <ProjectsTable
                projects={paginatedProjects}
                onViewDetails={handleViewProjectDetails}
                onEdit={handleEditProject}
                onArchive={handleArchiveProject}
                onRestore={handleRestoreProject}
                onManageTeam={handleManageTeam}
                onAssignTask={handleAssignTask}
                onViewTasks={handleViewTasks}
                canEdit={canEditProject}
                canArchive={canArchiveProject}
                canManageTeam={canEditProject}
                canAssignTask={canEditProject}
                canViewTasks={canEditProject}
              />
            )}

            {/* Pagination Controls */}
            {!projectsLoading && projectsTotalCount > 0 && (
              <div className="flex items-center justify-between mt-6">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {t("projects.showing", {
                      from: paginatedProjects.length > 0 ? ((projectsCurrentPage - 1) * projectsPageSize) + 1 : 0,
                      to: Math.min(projectsCurrentPage * projectsPageSize, projectsTotalCount),
                      total: projectsTotalCount
                    })}
                  </span>
                  {/* Page Size Selector */}
                  <select
                    className="select select-bordered select-sm"
                    value={projectsPageSize}
                    onChange={(e) => handleProjectsPageSizeChange(Number(e.target.value))}
                  >
                    <option value={10}>10</option>
                    <option value={25}>25</option>
                    <option value={50}>50</option>
                  </select>
                </div>
                <div className="join">
                  <button
                    className="join-item btn btn-sm"
                    onClick={() => handleProjectsPageChange(projectsCurrentPage - 1)}
                    disabled={projectsCurrentPage === 1}
                  >
                    «
                  </button>
                  {Array.from({ length: projectsTotalPages }, (_, i) => i + 1).map((page) => {
                    if (
                      page === 1 ||
                      page === projectsTotalPages ||
                      (page >= projectsCurrentPage - 1 && page <= projectsCurrentPage + 1)
                    ) {
                      return (
                        <button
                          key={page}
                          className={`join-item btn btn-sm ${page === projectsCurrentPage ? "btn-active" : ""}`}
                          onClick={() => handleProjectsPageChange(page)}
                        >
                          {page}
                        </button>
                      );
                    } else if (page === projectsCurrentPage - 2 || page === projectsCurrentPage + 2) {
                      return <span key={page} className="join-item btn btn-sm btn-disabled">...</span>;
                    }
                    return null;
                  })}
                  <button
                    className="join-item btn btn-sm"
                    onClick={() => handleProjectsPageChange(projectsCurrentPage + 1)}
                    disabled={projectsCurrentPage === projectsTotalPages}
                  >
                    »
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Overtime Tab Content */}
        {activeTab === "overtime" && (
          <>
            {/* Pending Approvals Section */}
            <div className="bg-base-100 rounded-lg shadow-md p-6 mb-8">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">
                ⏰ {t("pendingApprovals.title")} ({pendingTotalCount})
              </h2>

              {/* Search */}
              <div className="mb-6">
                <div className="form-control">
                  <input
                    type="text"
                    placeholder={t("pendingApprovals.searchPlaceholder")}
                    className="input input-bordered w-full"
                    value={pendingSearchQuery}
                    onChange={(e) => handlePendingSearchChange(e.target.value)}
                  />
                </div>
              </div>

              <PendingApprovalsTable
                requests={pendingRequests}
                onApprove={handleApprove}
                onDeny={handleDeny}
                onViewDetails={handleViewDetails}
              />

              {/* Pagination Controls */}
              {pendingTotalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-600">
                    {t("history.showing", {
                      from: pendingRequests.length > 0 ? ((pendingCurrentPage - 1) * pendingPageSize) + 1 : 0,
                      to: Math.min(pendingCurrentPage * pendingPageSize, pendingTotalCount),
                      total: pendingTotalCount
                    })}
                  </div>
                  <div className="join">
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => handlePendingPageChange(pendingCurrentPage - 1)}
                      disabled={pendingCurrentPage === 1}
                    >
                      «
                    </button>
                    {Array.from({ length: pendingTotalPages }, (_, i) => i + 1).map((page) => {
                      if (
                        page === 1 ||
                        page === pendingTotalPages ||
                        (page >= pendingCurrentPage - 1 && page <= pendingCurrentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            className={`join-item btn btn-sm ${page === pendingCurrentPage ? "btn-active" : ""}`}
                            onClick={() => handlePendingPageChange(page)}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === pendingCurrentPage - 2 || page === pendingCurrentPage + 2) {
                        return <span key={page} className="join-item btn btn-sm btn-disabled">...</span>;
                      }
                      return null;
                    })}
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => handlePendingPageChange(pendingCurrentPage + 1)}
                      disabled={pendingCurrentPage === pendingTotalPages}
                    >
                      »
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* History/Archive Section */}
            <div className="bg-base-100 rounded-lg shadow-md p-6">
              <h2 className="text-2xl font-bold text-gray-800 mb-6">
                📚 {t("history.title")}
              </h2>

              {/* Filters */}
              <div className="flex gap-4 mb-6">
                <div className="form-control flex-1">
                  <input
                    type="text"
                    placeholder={t("pendingApprovals.searchPlaceholder")}
                    className="input input-bordered w-full"
                    value={historySearchQuery}
                    onChange={(e) => handleHistorySearchChange(e.target.value)}
                  />
                </div>
                <div className="form-control w-64">
                  <select
                    className="select select-bordered w-full"
                    value={filterStatus}
                    onChange={(e) => handleStatusFilterChange(e.target.value)}
                  >
                    <option value="all">{tCommon("allStatus")}</option>
                    <option value="DeniedPM">{t("history.statusDeniedPM")}</option>
                    <option value="PendingGM">{t("history.statusPendingGM")}</option>
                    <option value="ApprovedGM">{t("history.statusApprovedGM")}</option>
                    <option value="DeniedGM">{t("history.statusDeniedGM")}</option>
                  </select>
                </div>
              </div>

              <HistoryTable
                requests={historyRequests}
                onViewDetails={handleViewDetails}
              />

              {/* Pagination Controls */}
              {historyTotalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-600">
                    {t("history.showing", {
                      from: historyRequests.length > 0 ? ((historyCurrentPage - 1) * historyPageSize) + 1 : 0,
                      to: Math.min(historyCurrentPage * historyPageSize, historyTotalCount),
                      total: historyTotalCount
                    })}
                  </div>
                  <div className="join">
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => handleHistoryPageChange(historyCurrentPage - 1)}
                      disabled={historyCurrentPage === 1}
                    >
                      «
                    </button>
                    {Array.from({ length: historyTotalPages }, (_, i) => i + 1).map((page) => {
                      // Show first page, last page, current page, and adjacent pages
                      if (
                        page === 1 ||
                        page === historyTotalPages ||
                        (page >= historyCurrentPage - 1 && page <= historyCurrentPage + 1)
                      ) {
                        return (
                          <button
                            key={page}
                            className={`join-item btn btn-sm ${page === historyCurrentPage ? "btn-active" : ""}`}
                            onClick={() => handleHistoryPageChange(page)}
                          >
                            {page}
                          </button>
                        );
                      } else if (page === historyCurrentPage - 2 || page === historyCurrentPage + 2) {
                        return <span key={page} className="join-item btn btn-sm btn-disabled">...</span>;
                      }
                      return null;
                    })}
                    <button
                      className="join-item btn btn-sm"
                      onClick={() => handleHistoryPageChange(historyCurrentPage + 1)}
                      disabled={historyCurrentPage === historyTotalPages}
                    >
                      »
                    </button>
                  </div>
                </div>
              )}
            </div>
          </>
        )}

        {/* Time Tracker Tab Content */}
        {activeTab === "time-tracker" && (
          <div className="space-y-8">
            {/* Personal Time Tracking Section */}
            <section>
              <MyTimeTrackingSection
                userId={currentUser?.id || 0}
                stats={myStats}
                tasks={myTasks}
                currentPage={myTasksCurrentPage}
                totalPages={myTasksTotalPages}
                totalCount={myTasksTotalCount}
                pageSize={tasksPageSize}
                showArchived={myShowArchived}
                projectFilter={myProjectFilter}
                searchQuery={myTaskSearchQuery}
                onPageChange={setMyTasksCurrentPage}
                onArchivedToggle={(show) => {
                  setMyShowArchived(show);
                  setMyTasksCurrentPage(1);
                }}
                onProjectFilterChange={setMyProjectFilter}
                onSearchChange={setMyTaskSearchQuery}
                onCreateTask={() => setIsCreateTaskModalOpen(true)}
                onTaskClick={handleTaskClick}
                onArchiveClick={handleArchiveClick}
                onLogTimeClick={handleLogTimeClick}
                onEditClick={handleEditTask}
                onStatusChange={fetchData}
              />
            </section>

            {/* Divider */}
            <div className="divider my-8"></div>

            {/* Team Time Tracking Section */}
            <section>
              <TeamTimeTrackingSection
                managerId={currentUser?.id || 0}
                tasks={teamTasks}
                currentPage={teamTasksCurrentPage}
                totalPages={teamTasksTotalPages}
                totalCount={teamTasksTotalCount}
                pageSize={tasksPageSize}
                showArchived={teamShowArchived}
                projectFilter={teamProjectFilter}
                employeeFilter={teamEmployeeFilter}
                searchQuery={teamTaskSearchQuery}
                projectStats={teamProjectStats}
                projectOptions={projects.map((p: Project) => ({
                  projectCode: p.projectCode,
                  projectDescription: p.projectDescription
                }))}
                onPageChange={setTeamTasksCurrentPage}
                onArchivedToggle={(show) => {
                  setTeamShowArchived(show);
                  setTeamTasksCurrentPage(1);
                }}
                onProjectFilterChange={(projectId) => {
                  setTeamProjectFilter(projectId);
                  setTeamTasksCurrentPage(1);
                }}
                onEmployeeFilterChange={(userId) => {
                  setTeamEmployeeFilter(userId);
                  setTeamTasksCurrentPage(1);
                }}
                onSearchChange={setTeamTaskSearchQuery}
                onTaskClick={handleTaskClick}
                onArchiveClick={handleArchiveClick}
                onLogTimeClick={handleLogTimeClick}
                onEditClick={handleEditTask}
              />
            </section>
          </div>
        )}

        {/* Workload Tab Content */}
        {activeTab === "workload" && (
          <WorkloadSection currentUserId={currentUser?.id || 0} />
        )}

        {/* Reports Tab Content */}
        {activeTab === "reports" && currentUser?.canAccessStatistics && (
          <ReportsSection />
        )}

        {activeTab === "gantt" && (
          <GanttSection variant="pm" />
        )}
      </div>

      {/* Approval Modal */}
      <ApprovalModal
        request={selectedRequest}
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSuccess={handleSuccess}
        pmId={currentUser?.id || 0}
        mode={modalMode}
      />

      {/* Time Tracking Modals */}
      {currentUser && (
        <>
          <CreateTaskModal
            isOpen={isCreateTaskModalOpen}
            onClose={() => setIsCreateTaskModalOpen(false)}
            onSubmit={handleCreateTask}
            userId={currentUser.id}
          />

          {selectedTaskForTimeLog && (
            <LogTimeModal
              isOpen={isLogTimeModalOpen}
              onClose={() => {
                setIsLogTimeModalOpen(false);
                setSelectedTaskForTimeLog(null);
              }}
              onSubmit={handleLogTime}
              taskId={selectedTaskForTimeLog.id}
              taskName={selectedTaskForTimeLog.name}
              taskStartDate={selectedTaskForTimeLog.startDate}
              taskEndDate={selectedTaskForTimeLog.endDate}
            />
          )}

          <TaskDetailsModal
            taskId={selectedTask?.id || null}
            isOpen={isTaskDetailsModalOpen}
            onClose={() => {
              setIsTaskDetailsModalOpen(false);
              setSelectedTask(null);
            }}
            onUpdate={fetchData}
            userId={currentUser.id}
          />

          <TaskTimeEntriesModal
            taskId={selectedTaskForTimeEntries?.id || null}
            taskName={selectedTaskForTimeEntries?.taskName || ''}
            taskDescription={selectedTaskForTimeEntries?.description}
            taskStatus={selectedTaskForTimeEntries?.status}
            isOpen={selectedTaskForTimeEntries !== null}
            onClose={() => setSelectedTaskForTimeEntries(null)}
            userRole="PM"
            onTimeEntryUpdated={fetchData}
          />

          <EditTaskModal
            isOpen={isEditTaskModalOpen}
            onClose={() => {
              setIsEditTaskModalOpen(false);
              setSelectedTaskForEdit(null);
            }}
            onSuccess={fetchData}
            task={selectedTaskForEdit}
            userId={currentUser.id}
            userRole="PM"
          />
        </>
      )}

      {/* Project Modals */}
      <CreateProjectModal
        isOpen={isCreateProjectModalOpen}
        onClose={() => setIsCreateProjectModalOpen(false)}
        onSubmit={handleCreateProject}
        currentUserId={currentUser?.id}
        currentUserRole={currentUser?.role}
        currentUserName={currentUser?.displayName}
      />

      <EditProjectModal
        isOpen={isEditProjectModalOpen}
        project={selectedProject}
        onClose={() => {
          setIsEditProjectModalOpen(false);
          setSelectedProject(null);
        }}
        onSubmit={handleUpdateProject}
      />

      <ProjectDetailsModal
        isOpen={isProjectDetailsModalOpen}
        project={selectedProject}
        onClose={() => {
          setIsProjectDetailsModalOpen(false);
          setSelectedProject(null);
        }}
        onEdit={handleEditFromDetails}
        onArchive={handleArchiveProject}
        onRestore={handleRestoreProject}
        canEdit={canEditProject}
        canArchive={canArchiveProject}
      />

      <ProjectTeamModal
        isOpen={isProjectTeamModalOpen}
        project={selectedProject}
        currentUserId={currentUser?.id || 0}
        onClose={() => {
          setIsProjectTeamModalOpen(false);
          setSelectedProject(null);
        }}
        onTeamUpdated={refetchProjects}
      />

      <AssignTaskModal
        isOpen={isAssignTaskModalOpen}
        project={selectedProject}
        currentUserId={currentUser?.id || 0}
        onClose={() => {
          setIsAssignTaskModalOpen(false);
          setSelectedProject(null);
        }}
        onTaskCreated={fetchData}
      />

      <ProjectTasksModal
        isOpen={isProjectTasksModalOpen}
        project={selectedProject}
        currentUserId={currentUser?.id || 0}
        userRole="PM"
        onClose={() => {
          setIsProjectTasksModalOpen(false);
          setSelectedProject(null);
        }}
      />
    </div>
  );
}

export default function PMPage() {
  return (
    <ProtectedRoute allowedRoles={["PM", "GM", "Admin"]}>
      <PMPageContent />
    </ProtectedRoute>
  );
}
