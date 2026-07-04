"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { useTranslations } from 'next-intl';
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/lib/auth/AuthContext";
import { translateBackendError } from "@/lib/utils/translateError";
import GMPendingApprovalsTable from "@/components/gm/GMPendingApprovalsTable";
import GMHistoryTable from "@/components/gm/GMHistoryTable";
import GMApprovalModal from "@/components/gm/GMApprovalModal";
import RoleTabs from "@/components/common/RoleTabs";
import { UserProfileMenu } from "@/components/UserProfileMenu";
import TimeTrackerStatsCards from "@/components/time-tracking/TimeTrackerStatsCards";
import TasksTable from "@/components/time-tracking/TasksTable";
import CreateTaskModal from "@/components/time-tracking/CreateTaskModal";
import LogTimeModal from "@/components/time-tracking/LogTimeModal";
import TaskDetailsModal from "@/components/time-tracking/TaskDetailsModal";
import TaskTimeEntriesModal from "@/components/time-tracking/TaskTimeEntriesModal";
import EditTaskModal from "@/components/time-tracking/EditTaskModal";
import MyTimeTrackingSection from "@/components/time-tracking/MyTimeTrackingSection";
import TeamTimeTrackingSection from "@/components/time-tracking/TeamTimeTrackingSection";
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
import { OvertimeRequest } from "@/types/overtime-request";
import { Project, CreateProjectInput, UpdateProjectInput } from "@/types/project";
import {
  getPendingGMApprovals,
  getGMHistory,
} from "@/lib/api/gm";
import { getUserById, User } from "@/lib/api/users";
import { projectsApi } from "@/lib/api/projects";
import {
  getAllTeamTasks,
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

function GMPageContent() {
  const { user: authUser, logout } = useAuth();
  const t = useTranslations('common');
  const tGm = useTranslations('gm');
  const tPm = useTranslations('pm');
  const tErrors = useTranslations('errors');
  const tGantt = useTranslations('gantt');

  // Tab navigation state - persisted in sessionStorage to survive theme changes
  const [activeTab, setActiveTabState] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("gm-active-tab") || "all-projects";
    }
    return "all-projects";
  });
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    sessionStorage.setItem("gm-active-tab", tab);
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

  // Personal time tracking state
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

  // Company time tracking state
  const [companyTasks, setCompanyTasks] = useState<TaskSummary[]>([]);
  const [companyTasksCurrentPage, setCompanyTasksCurrentPage] = useState(1);
  const [companyTasksTotalPages, setCompanyTasksTotalPages] = useState(1);
  const [companyTasksTotalCount, setCompanyTasksTotalCount] = useState(0);
  const tasksPageSize = 10;
  const [companyShowArchived, setCompanyShowArchived] = useState(false);
  const [companyProjectFilter, setCompanyProjectFilter] = useState<string>("");
  const [companyEmployeeFilter, setCompanyEmployeeFilter] = useState<string>("");
  const [companyTaskSearchQuery, setCompanyTaskSearchQuery] = useState("");
  // Debounced version sent to the backend so search hits all pages, not just the current one.
  const [companyTaskSearchDebounced, setCompanyTaskSearchDebounced] = useState("");
  const [companyProjectStats, setCompanyProjectStats] = useState<TimeTrackingStats | null>(null);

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

  // Projects state (All Projects tab)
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
        const errorMsg = err instanceof Error ? err.message : "Failed to load data";
        setError(translateBackendError(errorMsg, tErrors));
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

        const pendingResult = await getPendingGMApprovals(currentUser.id, pendingParams);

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

  // Fetch overtime history with pagination and server-side search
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

        const historyResult = await getGMHistory(currentUser.id, historyParams);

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

  // Fetch personal time tracking data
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
      setCompanyTaskSearchDebounced(companyTaskSearchQuery);
      setCompanyTasksCurrentPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [companyTaskSearchQuery]);

  // Fetch company time tracking data
  useEffect(() => {
    if (!currentUser || activeTab !== "time-tracker") return;

    const fetchCompanyTimeTrackingData = async () => {
      try {
        const tasksParams: any = {
          pageNumber: companyTasksCurrentPage,
          pageSize: tasksPageSize,
          isArchived: companyShowArchived,
        };

        if (companyProjectFilter) {
          tasksParams.projectId = companyProjectFilter;
        }
        if (companyEmployeeFilter) {
          tasksParams.userId = parseInt(companyEmployeeFilter);
        }
        if (companyTaskSearchDebounced) {
          tasksParams.searchQuery = companyTaskSearchDebounced;
        }

        // GM/Admin uses getAllTeamTasks API to see all tasks across all projects
        const tasksResult = await getAllTeamTasks(tasksParams);

        setCompanyTasks(tasksResult.data);
        setCompanyTasksTotalPages(tasksResult.pagination.totalPages);
        setCompanyTasksTotalCount(tasksResult.pagination.totalCount);
      } catch (err) {
        console.error("Data fetch error:", err);
      }
    };

    fetchCompanyTimeTrackingData();
  }, [currentUser, activeTab, companyTasksCurrentPage, companyShowArchived, companyProjectFilter, companyEmployeeFilter, companyTaskSearchDebounced]);

  // Fetch company project statistics (independent of pagination and showArchived)
  useEffect(() => {
    if (!currentUser || activeTab !== "time-tracker") return;

    const fetchCompanyProjectStats = async () => {
      try {
        const filters: { projectId?: string; userId?: number } = {};
        if (companyProjectFilter) filters.projectId = companyProjectFilter;
        if (companyEmployeeFilter) filters.userId = parseInt(companyEmployeeFilter);

        const stats = await getAllTeamStatistics(filters);
        setCompanyProjectStats(stats);
      } catch {
        setCompanyProjectStats(null);
      }
    };

    fetchCompanyProjectStats();
  }, [currentUser, activeTab, companyProjectFilter, companyEmployeeFilter]);

  // Fetch projects data when user is loaded or tab changes to all-projects or time-tracker
  useEffect(() => {
    if (!currentUser || (activeTab !== "all-projects" && activeTab !== "time-tracker")) return;

    const fetchProjectsData = async () => {
      try {
        setProjectsLoading(true);
        // GM/Admin see all projects - use optimized single-call endpoint
        const projectsList = await projectsApi.getAllProjectsWithDetails(showArchivedProjects);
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
      const projectsList = await projectsApi.getAllProjectsWithDetails(showArchivedProjects);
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
    // Refresh pending approvals
    if (!currentUser) return;

    try {
      const pendingParams: { pageNumber: number; pageSize: number; search?: string } = {
        pageNumber: pendingCurrentPage,
        pageSize: pendingPageSize,
      };

      if (pendingSearchQuery) {
        pendingParams.search = pendingSearchQuery;
      }

      const pendingResult = await getPendingGMApprovals(currentUser.id, pendingParams);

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
    setProjectsCurrentPage(1);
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

        const pendingResult = await getPendingGMApprovals(currentUser.id, pendingParams);

        setPendingRequests(pendingResult.data);
        setPendingTotalPages(pendingResult.pagination.totalPages);
        setPendingTotalCount(pendingResult.pagination.totalCount);
        setPendingCurrentPage(1);
        setHistoryCurrentPage(1);
      } else if (activeTab === "time-tracker") {
        // Fetch both personal and company data
        const myTasksParams: any = {
          pageNumber: myTasksCurrentPage,
          pageSize: tasksPageSize,
          isArchived: myShowArchived,
        };

        if (myProjectFilter) {
          myTasksParams.projectId = myProjectFilter;
        }

        const companyTasksParams: any = {
          pageNumber: companyTasksCurrentPage,
          pageSize: tasksPageSize,
          isArchived: companyShowArchived,
        };

        if (companyProjectFilter) {
          companyTasksParams.projectId = companyProjectFilter;
        }
        if (companyEmployeeFilter) {
          companyTasksParams.userId = parseInt(companyEmployeeFilter);
        }

        // Fetch all data in parallel
        const [myStatsResult, myTasksResult, companyTasksResult] =
          await Promise.all([
            getUserTaskStatistics(currentUser.id),
            getUserTasks(currentUser.id, myTasksParams),
            getAllTeamTasks(companyTasksParams),
          ]);

        setMyStats(myStatsResult);
        setMyTasks(myTasksResult.data);
        setMyTasksTotalPages(myTasksResult.pagination.totalPages);
        setMyTasksTotalCount(myTasksResult.pagination.totalCount);

        setCompanyTasks(companyTasksResult.data);
        setCompanyTasksTotalPages(companyTasksResult.pagination.totalPages);
        setCompanyTasksTotalCount(companyTasksResult.pagination.totalCount);
      }
    } catch (err) {
      console.error("Data fetch error:", err);
    }
  };

  // Refresh helper functions
  const refreshMyData = async () => {
    if (!currentUser) return;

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
  };

  // Time tracking handlers
  const handleCreateTask = async (data: CreateTaskInput) => {
    if (!currentUser) return;
    await createTask(currentUser.id, data);
    await refreshMyData(); // Only refresh personal data
  };

  const handleLogTime = async (data: CreateTimeEntryInput) => {
    if (!currentUser) return;
    await createTimeEntry(data);
    await refreshMyData(); // Only refresh personal data
  };

  const handleTaskClick = async (task: TaskSummary) => {
    setSelectedTaskForTimeEntries(task);
  };

  const handleArchiveClick = async (taskId: number) => {
    if (!currentUser) return;

    const task = myTasks.find((t) => t.id === taskId) || companyTasks.find((t) => t.id === taskId);
    if (!task) return;

    try {
      if (task.isArchived) {
        await unarchiveTask(taskId, currentUser.id);
      } else {
        await archiveTask(taskId, currentUser.id);
      }
      await refreshMyData(); // Only refresh personal data
    } catch (err) {
      alert(tErrors('failedToArchive'));
    }
  };

  const handleLogTimeClick = (taskId: number) => {
    // Check both personal and company tasks
    const task = myTasks.find((t) => t.id === taskId) || companyTasks.find((t) => t.id === taskId);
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

  // Define tabs - all-projects is first
  const tabs = [
    { id: "all-projects", label: tGm('tabs.allProjects') },
    { id: "time-tracker", label: tGm('tabs.timeTracker') },
    { id: "workload", label: tGm('tabs.workload') },
    { id: "overtime", label: tGm('tabs.overtimeApprovals') },
    { id: "reports", label: tGm('tabs.reports') },
    { id: "gantt", label: tGantt('title') },
  ];

  if (isLoading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="mt-4 text-gray-600">{t('loading')}</p>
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
            <h3 className="font-bold">{tErrors('loadingData')}</h3>
            <div className="text-sm">{error}</div>
          </div>
          <button onClick={fetchData} className="btn btn-sm">
            {t('retry')}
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
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{tGm('dashboard.title')}</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  {activeTab === "overtime"
                    ? tGm('dashboard.descriptionOvertime')
                    : tGm('dashboard.descriptionTimeTracker')}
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
        {/* All Projects Tab Content */}
        {activeTab === "all-projects" && (
          <div className="bg-base-100 rounded-lg shadow-md p-6">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-2xl font-bold text-gray-800 dark:text-white">
                {tPm("projects.titleAllProjects")}
              </h2>
              <button
                onClick={() => setIsCreateProjectModalOpen(true)}
                className="btn btn-primary gap-2"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
                </svg>
                {tPm("projects.addProject")}
              </button>
            </div>

            {/* Search and Filters */}
            <div className="flex gap-4 mb-6">
              <div className="form-control flex-1">
                <input
                  type="text"
                  placeholder={tPm("projects.searchPlaceholder")}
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
                <span className="label-text">{tPm("projects.showArchived")}</span>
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
                canEdit={true}
                canArchive={true}
                canManageTeam={true}
                canAssignTask={true}
                canViewTasks={true}
              />
            )}

            {/* Pagination Controls */}
            {!projectsLoading && projectsTotalCount > 0 && (
              <div className="flex items-center justify-between mt-6">
                <div className="flex items-center gap-4">
                  <span className="text-sm text-gray-600 dark:text-gray-400">
                    {tPm("projects.showing", {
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
                {projectsTotalPages > 1 && (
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
                )}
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
                ⏰ {tGm('pendingApprovals.title')} ({pendingTotalCount})
              </h2>

              {/* Search */}
              <div className="mb-6">
                <div className="form-control">
                  <input
                    type="text"
                    placeholder={tGm('pendingApprovals.searchPlaceholder')}
                    className="input input-bordered w-full"
                    value={pendingSearchQuery}
                    onChange={(e) => handlePendingSearchChange(e.target.value)}
                  />
                </div>
              </div>

              <GMPendingApprovalsTable
                requests={pendingRequests}
                onApprove={handleApprove}
                onDeny={handleDeny}
                onViewDetails={handleViewDetails}
              />

              {/* Pagination Controls */}
              {pendingTotalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-600">
                    {tGm('history.showing', {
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
                📚 {tGm('history.title')}
              </h2>

              {/* Filters */}
              <div className="flex gap-4 mb-6">
                <div className="form-control flex-1">
                  <input
                    type="text"
                    placeholder={tGm('history.searchPlaceholder')}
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
                    <option value="all">{t('allStatus')}</option>
                    <option value="ApprovedGM">{tGm('history.statusApprovedGM')}</option>
                    <option value="DeniedGM">{tGm('history.statusDeniedGM')}</option>
                  </select>
                </div>
              </div>

              <GMHistoryTable
                requests={historyRequests}
                onViewDetails={handleViewDetails}
              />

              {/* Pagination Controls */}
              {historyTotalPages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <div className="text-sm text-gray-600">
                    {tGm('history.showing', {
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

            {/* Company Time Tracking Section */}
            <section>
              <TeamTimeTrackingSection
                managerId={currentUser?.id || 0}
                tasks={companyTasks}
                currentPage={companyTasksCurrentPage}
                totalPages={companyTasksTotalPages}
                totalCount={companyTasksTotalCount}
                pageSize={tasksPageSize}
                showArchived={companyShowArchived}
                projectFilter={companyProjectFilter}
                employeeFilter={companyEmployeeFilter}
                searchQuery={companyTaskSearchQuery}
                projectStats={companyProjectStats}
                projectOptions={projects.map((p: Project) => ({
                  projectCode: p.projectCode,
                  projectDescription: p.projectDescription
                }))}
                onPageChange={setCompanyTasksCurrentPage}
                onArchivedToggle={(show) => {
                  setCompanyShowArchived(show);
                  setCompanyTasksCurrentPage(1);
                }}
                onProjectFilterChange={setCompanyProjectFilter}
                onEmployeeFilterChange={setCompanyEmployeeFilter}
                onSearchChange={setCompanyTaskSearchQuery}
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
        {activeTab === "reports" && (
          <ReportsSection />
        )}

        {activeTab === "gantt" && (
          <GanttSection variant="gm" />
        )}
      </div>

      {/* Approval Modal */}
      <GMApprovalModal
        request={selectedRequest}
        isOpen={isModalOpen}
        onClose={handleModalClose}
        onSuccess={handleSuccess}
        gmId={currentUser?.id || 0}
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
            userRole="GM"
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
            userRole="GM"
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
        canEdit={true}
        canArchive={true}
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
        userRole="GM"
        onClose={() => {
          setIsProjectTasksModalOpen(false);
          setSelectedProject(null);
        }}
      />
    </div>
  );
}

export default function GMPage() {
  return (
    <ProtectedRoute allowedRoles={["GM", "Admin"]}>
      <GMPageContent />
    </ProtectedRoute>
  );
}
