"use client";

import { useState, useEffect } from "react";
import Image from "next/image";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTranslations } from 'next-intl';

// Common components
import RoleTabs from "@/components/common/RoleTabs";
import { UserProfileMenu } from "@/components/UserProfileMenu";

// Overtime imports
import StatsCards from "@/components/employee/StatsCards";
import RequestsTable from "@/components/employee/RequestsTable";
import CreateRequestModal from "@/components/employee/CreateRequestModal";
import RequestDetailsModal from "@/components/employee/RequestDetailsModal";
import { OvertimeRequest, EmployeeStats } from "@/types/overtime-request";
import {
  getOvertimeRequestsByRequester,
  getEmployeeStatistics,
} from "@/lib/api/overtime-requests";

// Time tracking imports
import { TimeTrackerOverview, TimeTrackerHoursSummary } from "@/components/time-tracking/TimeTrackerStatsCards";
import TasksTable, { SortField, SortDirection } from "@/components/time-tracking/TasksTable";
import CreateTaskModal from "@/components/time-tracking/CreateTaskModal";
import EditTaskModal from "@/components/time-tracking/EditTaskModal";
import LogTimeModal from "@/components/time-tracking/LogTimeModal";
import TaskDetailsModal from "@/components/time-tracking/TaskDetailsModal";
import TaskTimeEntriesModal from "@/components/time-tracking/TaskTimeEntriesModal";
import {
  TaskSummary,
  TimeTrackingStats,
  CreateTaskInput,
  CreateTimeEntryInput,
} from "@/types/time-tracking";
import {
  getUserTasks,
  getUserTaskStatistics,
  createTask,
  createTimeEntry,
  archiveTask,
  unarchiveTask,
} from "@/lib/api/time-tracking";

import { getUserById, User } from "@/lib/api/users";
import { ReportsSection } from "@/components/gm/reports";

function EmployeePageContent() {
  const { user: authUser, logout } = useAuth();
  const t = useTranslations('employee');
  const tDashboard = useTranslations('employee.dashboard');
  const tRequests = useTranslations('employee.overtimeRequests');
  const tTimeTracking = useTranslations('timeTracking');
  const tCommon = useTranslations('common');
  // Tab navigation state - persisted in sessionStorage to survive theme changes
  const [activeTab, setActiveTabState] = useState(() => {
    if (typeof window !== "undefined") {
      return sessionStorage.getItem("employee-active-tab") || "time-tracker";
    }
    return "time-tracker";
  });
  const setActiveTab = (tab: string) => {
    setActiveTabState(tab);
    sessionStorage.setItem("employee-active-tab", tab);
  };
  const [currentUser, setCurrentUser] = useState<User | null>(null);

  // Overtime state
  const [isCreateRequestModalOpen, setIsCreateRequestModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<OvertimeRequest | null>(null);
  const [editingRequest, setEditingRequest] = useState<OvertimeRequest | null>(null);
  const [overtimeFilterStatus, setOvertimeFilterStatus] = useState<string>("all");
  const [overtimeSearchQuery, setOvertimeSearchQuery] = useState("");
  const [overtimeCurrentPage, setOvertimeCurrentPage] = useState(1);
  const [overtimeTotalPages, setOvertimeTotalPages] = useState(1);
  const [overtimeTotalCount, setOvertimeTotalCount] = useState(0);
  const [requests, setRequests] = useState<OvertimeRequest[]>([]);
  const [overtimeStats, setOvertimeStats] = useState<EmployeeStats>({
    totalRequests: 0,
    approved: 0,
    pending: 0,
    denied: 0,
    drafts: 0,
    totalEstimatedHours: 0,
    totalActualHours: 0,
  });

  // Time tracking state
  const [isCreateTaskModalOpen, setIsCreateTaskModalOpen] = useState(false);
  const [isLogTimeModalOpen, setIsLogTimeModalOpen] = useState(false);
  const [selectedTaskForEdit, setSelectedTaskForEdit] = useState<TaskSummary | null>(null);
  const [selectedTaskId, setSelectedTaskId] = useState<number | null>(null);
  const [selectedTaskForTime, setSelectedTaskForTime] = useState<{
    id: number;
    name: string;
    startDate: string;
    endDate: string;
  } | null>(null);
  const [selectedTaskForTimeEntries, setSelectedTaskForTimeEntries] = useState<TaskSummary | null>(null);
  const [showArchivedTasks, setShowArchivedTasks] = useState(false);
  const [sortField, setSortField] = useState<SortField>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [taskFilterProject, setTaskFilterProject] = useState<string>("");
  const [tasksCurrentPage, setTasksCurrentPage] = useState(1);
  const [tasksTotalPages, setTasksTotalPages] = useState(1);
  const [tasksTotalCount, setTasksTotalCount] = useState(0);
  const [tasks, setTasks] = useState<TaskSummary[]>([]);
  const [timeTrackingStats, setTimeTrackingStats] = useState<TimeTrackingStats>({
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

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const pageSize = 10;

  // Fetch user data from authenticated user
  useEffect(() => {
    const initUser = async () => {
      if (!authUser) return;

      try {
        const user = await getUserById(authUser.id);
        setCurrentUser(user);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load user data");
      }
    };
    initUser();
  }, [authUser]);

  // Fetch data based on active tab
  useEffect(() => {
    if (!currentUser) return;

    if (activeTab === "overtime") {
      fetchOvertimeData();
    } else if (activeTab === "time-tracker") {
      fetchTimeTrackingData();
    }
  }, [
    currentUser,
    activeTab,
    overtimeCurrentPage,
    overtimeFilterStatus,
    overtimeSearchQuery,
    tasksCurrentPage,
    showArchivedTasks,
    taskFilterProject,
  ]);

  const fetchOvertimeData = async () => {
    if (!currentUser) return;

    try {
      setIsLoading(true);
      setError(null);

      const apiParams: any = {
        pageNumber: overtimeCurrentPage,
        pageSize: pageSize,
      };

      if (overtimeFilterStatus !== "all") {
        apiParams.status = overtimeFilterStatus;
      }

      if (overtimeSearchQuery.trim()) {
        apiParams.search = overtimeSearchQuery.trim();
      }

      const [statsResult, requestsResult] = await Promise.all([
        getEmployeeStatistics(currentUser.id),
        getOvertimeRequestsByRequester(currentUser.id, apiParams),
      ]);

      setOvertimeStats(statsResult);
      setRequests(requestsResult.data);
      setOvertimeTotalPages(requestsResult.pagination.totalPages);
      setOvertimeTotalCount(requestsResult.pagination.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load overtime data");
    } finally {
      setIsLoading(false);
    }
  };

  const fetchTimeTrackingData = async () => {
    if (!currentUser) return;

    try {
      setIsLoading(true);
      setError(null);

      const apiParams: any = {
        pageNumber: tasksCurrentPage,
        pageSize: pageSize,
        isArchived: showArchivedTasks,
      };

      if (taskFilterProject) {
        apiParams.projectId = taskFilterProject;
      }

      const [statsResult, tasksResult] = await Promise.all([
        getUserTaskStatistics(currentUser.id),
        getUserTasks(currentUser.id, apiParams),
      ]);

      setTimeTrackingStats(statsResult);
      setTasks(tasksResult.data);
      setTasksTotalPages(tasksResult.pagination.totalPages);
      setTasksTotalCount(tasksResult.pagination.totalCount);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load time tracking data");
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateTask = async (data: CreateTaskInput) => {
    if (!currentUser) return;
    await createTask(currentUser.id, data);
    fetchTimeTrackingData();
  };

  const handleLogTime = async (data: CreateTimeEntryInput) => {
    if (!currentUser) return;
    await createTimeEntry(data);
    fetchTimeTrackingData();
  };

  const handleArchiveTask = async (taskId: number) => {
    if (!currentUser) return;

    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;

    try {
      if (task.isArchived) {
        await unarchiveTask(taskId, currentUser.id);
      } else {
        await archiveTask(taskId, currentUser.id);
      }
      await fetchTimeTrackingData();
    } catch (error) {
      setError(error instanceof Error ? error.message : "Failed to update task");
    }
  };

  const handleLogTimeClick = (taskId: number) => {
    const task = tasks.find((t) => t.id === taskId);
    if (task) {
      setSelectedTaskForTime({
        id: task.id,
        name: task.taskName,
        startDate: task.startDate,
        endDate: task.endDate
      });
      setIsLogTimeModalOpen(true);
    }
  };

  const handleTaskClick = (task: TaskSummary) => {
    setSelectedTaskForTimeEntries(task);
  };

  const handleEditTask = (task: TaskSummary) => {
    setSelectedTaskForEdit(task);
  };

  const handleViewRequest = (request: OvertimeRequest) => {
    setSelectedRequest(request);
  };

  const handleEditRequest = (request: OvertimeRequest) => {
    setEditingRequest(request);
    setIsCreateRequestModalOpen(true);
  };

  const handleOvertimeFilterChange = (newStatus: string) => {
    setOvertimeFilterStatus(newStatus);
    setOvertimeCurrentPage(1);
  };

  const tabs = [
    { id: "time-tracker", label: t('tabs.timeTracker') },
    { id: "overtime", label: t('tabs.overtimeRequests') },
    ...(currentUser?.canAccessStatistics ? [{ id: "reports", label: tCommon('reports') }] : []),
  ];

  if (!currentUser) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg text-primary"></span>
          <p className="mt-4 text-gray-600">{tCommon('loading')}</p>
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
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{tDashboard('title')}</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">
                  {activeTab === "overtime"
                    ? tDashboard('descriptionOvertime')
                    : tDashboard('descriptionTimeTracker')}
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
        {error && (
          <div className="alert alert-error mb-6">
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
            <span>{error}</span>
          </div>
        )}

        {/* Overtime Tab Content */}
        {activeTab === "overtime" && (
          <>
            <StatsCards stats={overtimeStats} />

            <div className="mt-8 bg-base-100 rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">{tRequests('title')}</h2>
                <button
                  onClick={() => setIsCreateRequestModalOpen(true)}
                  className="btn btn-primary gap-2"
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
                      d="M12 4v16m8-8H4"
                    />
                  </svg>
                  {tRequests('createButton')}
                </button>
              </div>

              <div className="flex gap-4 mb-6">
                <div className="form-control flex-1">
                  <input
                    type="text"
                    placeholder={tRequests('searchPlaceholder')}
                    className="input input-bordered w-full"
                    value={overtimeSearchQuery}
                    onChange={(e) => {
                      setOvertimeSearchQuery(e.target.value);
                      setOvertimeCurrentPage(1);
                    }}
                  />
                </div>
                <div className="form-control w-64">
                  <select
                    className="select select-bordered w-full"
                    value={overtimeFilterStatus}
                    onChange={(e) => handleOvertimeFilterChange(e.target.value)}
                  >
                    <option value="all">{tRequests('allStatus')}</option>
                    <option value="Draft">{tRequests('statusDraft')}</option>
                    <option value="PendingPM">{tRequests('statusPendingPM')}</option>
                    <option value="PendingGM">{tRequests('statusPendingGM')}</option>
                    <option value="ApprovedGM">{tRequests('statusApproved')}</option>
                    <option value="DeniedPM">{tRequests('statusDeniedPM')}</option>
                    <option value="DeniedGM">{tRequests('statusDeniedGM')}</option>
                    <option value="Cancelled">{tRequests('statusCancelled')}</option>
                  </select>
                </div>
              </div>

              {isLoading ? (
                <div className="text-center py-12">
                  <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
              ) : (
                <>
                  <RequestsTable
                    requests={requests}
                    onViewRequest={handleViewRequest}
                  />

                  {overtimeTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-6">
                      <div className="text-sm text-gray-600">
                        {tRequests('pagination', {
                          from: requests.length > 0 ? (overtimeCurrentPage - 1) * pageSize + 1 : 0,
                          to: Math.min(overtimeCurrentPage * pageSize, overtimeTotalCount),
                          total: overtimeTotalCount
                        })}
                      </div>
                      <div className="join">
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setOvertimeCurrentPage(overtimeCurrentPage - 1)}
                          disabled={overtimeCurrentPage === 1}
                        >
                          «
                        </button>
                        {Array.from({ length: overtimeTotalPages }, (_, i) => i + 1).map(
                          (page) => {
                            if (
                              page === 1 ||
                              page === overtimeTotalPages ||
                              (page >= overtimeCurrentPage - 1 &&
                                page <= overtimeCurrentPage + 1)
                            ) {
                              return (
                                <button
                                  key={page}
                                  className={`join-item btn btn-sm ${page === overtimeCurrentPage ? "btn-active" : ""}`}
                                  onClick={() => setOvertimeCurrentPage(page)}
                                >
                                  {page}
                                </button>
                              );
                            } else if (
                              page === overtimeCurrentPage - 2 ||
                              page === overtimeCurrentPage + 2
                            ) {
                              return (
                                <span key={page} className="join-item btn btn-sm btn-disabled">
                                  ...
                                </span>
                              );
                            }
                            return null;
                          }
                        )}
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setOvertimeCurrentPage(overtimeCurrentPage + 1)}
                          disabled={overtimeCurrentPage === overtimeTotalPages}
                        >
                          »
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>
          </>
        )}

        {/* Time Tracker Tab Content */}
        {activeTab === "time-tracker" && (
          <>
            {/* Time Tracking Overview */}
            <TimeTrackerOverview stats={timeTrackingStats} />

            {/* My Tasks Section */}
            <div className="mt-6 bg-base-100 rounded-lg shadow-md p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold text-gray-800">{tTimeTracking('myTasks')}</h2>
                <div className="flex gap-3">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      className="checkbox checkbox-sm"
                      checked={showArchivedTasks}
                      onChange={(e) => {
                        setShowArchivedTasks(e.target.checked);
                        setTasksCurrentPage(1);
                      }}
                    />
                    <span className="text-sm">{tTimeTracking('showArchived')}</span>
                  </label>
                  {taskFilterProject && (
                    <button
                      onClick={() => {
                        setTaskFilterProject("");
                        setTasksCurrentPage(1);
                      }}
                      className="btn btn-ghost btn-sm"
                    >
                      {tTimeTracking('clearFilter')}
                    </button>
                  )}
                  <button
                    onClick={() => setIsCreateTaskModalOpen(true)}
                    className="btn btn-primary gap-2"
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
                        d="M12 4v16m8-8H4"
                      />
                    </svg>
                    {tTimeTracking('createTask')}
                  </button>
                </div>
              </div>

              {isLoading ? (
                <div className="text-center py-12">
                  <span className="loading loading-spinner loading-lg text-primary"></span>
                </div>
              ) : (
                <>
                  <TasksTable
                    tasks={tasks}
                    onTaskClick={handleTaskClick}
                    onArchiveClick={handleArchiveTask}
                    onLogTimeClick={handleLogTimeClick}
                    onEditClick={handleEditTask}
                    sortField={sortField}
                    sortDirection={sortDirection}
                    onSortChange={(field, direction) => {
                      setSortField(field);
                      setSortDirection(direction);
                    }}
                    showSortToggle={true}
                    userId={currentUser?.id}
                    onStatusChange={fetchTimeTrackingData}
                  />

                  {tasksTotalPages > 1 && (
                    <div className="flex items-center justify-between mt-6">
                      <div className="text-sm text-gray-600">
                        {tTimeTracking('tasksPagination', {
                          from: tasks.length > 0 ? (tasksCurrentPage - 1) * pageSize + 1 : 0,
                          to: Math.min(tasksCurrentPage * pageSize, tasksTotalCount),
                          total: tasksTotalCount
                        })}
                      </div>
                      <div className="join">
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setTasksCurrentPage(tasksCurrentPage - 1)}
                          disabled={tasksCurrentPage === 1}
                        >
                          «
                        </button>
                        {Array.from({ length: tasksTotalPages }, (_, i) => i + 1).map(
                          (page) => {
                            if (
                              page === 1 ||
                              page === tasksTotalPages ||
                              (page >= tasksCurrentPage - 1 && page <= tasksCurrentPage + 1)
                            ) {
                              return (
                                <button
                                  key={page}
                                  className={`join-item btn btn-sm ${page === tasksCurrentPage ? "btn-active" : ""}`}
                                  onClick={() => setTasksCurrentPage(page)}
                                >
                                  {page}
                                </button>
                              );
                            } else if (
                              page === tasksCurrentPage - 2 ||
                              page === tasksCurrentPage + 2
                            ) {
                              return (
                                <span key={page} className="join-item btn btn-sm btn-disabled">
                                  ...
                                </span>
                              );
                            }
                            return null;
                          }
                        )}
                        <button
                          className="join-item btn btn-sm"
                          onClick={() => setTasksCurrentPage(tasksCurrentPage + 1)}
                          disabled={tasksCurrentPage === tasksTotalPages}
                        >
                          »
                        </button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </div>

            {/* Hours Summary and Project Breakdown */}
            <div className="mt-6">
              <TimeTrackerHoursSummary
                stats={timeTrackingStats}
                onProjectClick={(projectId: string) => {
                  setTaskFilterProject(projectId);
                  setTasksCurrentPage(1);
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* Modals */}
      {currentUser && (
        <>
          {/* Overtime Modals */}
          <CreateRequestModal
            isOpen={isCreateRequestModalOpen}
            onClose={() => {
              setIsCreateRequestModalOpen(false);
              setEditingRequest(null);
            }}
            onSuccess={() => {
              setOvertimeCurrentPage(1);
              fetchOvertimeData();
              setEditingRequest(null);
            }}
            currentUserId={currentUser.id}
            editRequest={editingRequest}
          />

          <RequestDetailsModal
            request={selectedRequest}
            isOpen={selectedRequest !== null}
            onClose={() => setSelectedRequest(null)}
            onUpdate={fetchOvertimeData}
            onEdit={handleEditRequest}
          />

          {/* Time Tracking Modals */}
          <CreateTaskModal
            isOpen={isCreateTaskModalOpen}
            onClose={() => setIsCreateTaskModalOpen(false)}
            onSubmit={handleCreateTask}
            userId={currentUser.id}
          />

          <EditTaskModal
            isOpen={selectedTaskForEdit !== null}
            onClose={() => setSelectedTaskForEdit(null)}
            onSuccess={fetchTimeTrackingData}
            task={selectedTaskForEdit}
            userId={currentUser.id}
            userRole="Employee"
          />

          {selectedTaskForTime && (
            <LogTimeModal
              isOpen={isLogTimeModalOpen}
              onClose={() => {
                setIsLogTimeModalOpen(false);
                setSelectedTaskForTime(null);
              }}
              onSubmit={handleLogTime}
              taskId={selectedTaskForTime.id}
              taskName={selectedTaskForTime.name}
              taskStartDate={selectedTaskForTime.startDate}
              taskEndDate={selectedTaskForTime.endDate}
            />
          )}

          <TaskDetailsModal
            taskId={selectedTaskId}
            isOpen={selectedTaskId !== null}
            onClose={() => setSelectedTaskId(null)}
            onUpdate={fetchTimeTrackingData}
            onLogTime={(taskId) => handleLogTimeClick(taskId)}
            userId={currentUser.id}
          />

          <TaskTimeEntriesModal
            taskId={selectedTaskForTimeEntries?.id || null}
            taskName={selectedTaskForTimeEntries?.taskName || ''}
            taskDescription={selectedTaskForTimeEntries?.description}
            isOpen={selectedTaskForTimeEntries !== null}
            onClose={() => setSelectedTaskForTimeEntries(null)}
          />
        </>
      )}

      {/* Reports Tab Content */}
      {activeTab === "reports" && currentUser?.canAccessStatistics && (
        <ReportsSection />
      )}
    </div>
  );
}

export default function EmployeePage() {
  return (
    <ProtectedRoute allowedRoles={["User", "PM", "GM", "Admin"]}>
      <EmployeePageContent />
    </ProtectedRoute>
  );
}
