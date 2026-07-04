"use client";

import { useState, useMemo } from 'react';
import { useTranslations } from 'next-intl';
import { TimeTrackingStats } from "@/types/time-tracking";

interface TimeTrackerStatsCardsProps {
  stats: TimeTrackingStats;
  onProjectClick?: (projectId: string) => void;
}

/**
 * TimeTrackerOverview Component
 *
 * Displays the main stats grid for time tracking:
 * - Active tasks, hours today/this week/month, active projects
 */
export function TimeTrackerOverview({ stats }: { stats: TimeTrackingStats }) {
  const t = useTranslations('timeTracking');

  return (
    <div>
      <h3 className="text-lg font-semibold text-gray-700 mb-3">{t('overview')}</h3>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
          {/* Active Tasks */}
          <div className="stat bg-base-100 rounded-lg shadow-md overflow-hidden">
            <div className="stat-figure text-primary hidden 2xl:block">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2"
                />
              </svg>
            </div>
            <div className="stat-title">{t('stats.activeTasks')}</div>
            <div className="stat-value text-primary">{stats.activeTasks}</div>
            <div className="stat-desc">
              {stats.totalTasks} {t('stats.totalTasks')} ({stats.archivedTasks} {t('stats.archived')})
            </div>
          </div>

          {/* Today */}
          <div className="stat bg-base-100 rounded-lg shadow-md overflow-hidden">
            <div className="stat-figure text-info hidden 2xl:block">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="stat-title">{t('stats.today')}</div>
            <div className="stat-value text-info">{stats.totalHoursToday.toFixed(1)}h</div>
            <div className="stat-desc">{t('stats.hoursLoggedToday')}</div>
          </div>

          {/* This Week */}
          <div className="stat bg-base-100 rounded-lg shadow-md overflow-hidden">
            <div className="stat-figure text-success hidden 2xl:block">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"
                />
              </svg>
            </div>
            <div className="stat-title">{t('stats.thisWeek')}</div>
            <div className="stat-value text-success">{stats.totalHoursThisWeek.toFixed(1)}h</div>
            <div className="stat-desc">{t('stats.hoursLoggedThisWeek')}</div>
          </div>

          {/* This Month */}
          <div className="stat bg-base-100 rounded-lg shadow-md overflow-hidden">
            <div className="stat-figure text-accent hidden 2xl:block">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                />
              </svg>
            </div>
            <div className="stat-title">{t('stats.thisMonth')}</div>
            <div className="stat-value text-accent">{stats.totalHoursThisMonth.toFixed(1)}h</div>
            <div className="stat-desc">{t('stats.hoursLoggedThisMonth')}</div>
          </div>

          {/* Active Projects */}
          <div className="stat bg-base-100 rounded-lg shadow-md overflow-hidden">
            <div className="stat-figure text-warning hidden 2xl:block">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 012-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10"
                />
              </svg>
            </div>
            <div className="stat-title">{t('stats.activeProjects')}</div>
            <div className="stat-value text-warning">{stats.totalProjects}</div>
            <div className="stat-desc">{t('stats.projectsWithTasks')}</div>
          </div>
        </div>
      </div>
  );
}

/**
 * TimeTrackerHoursSummary Component
 *
 * Displays hours summary with progress bar and project breakdown
 */
export function TimeTrackerHoursSummary({
  stats,
  onProjectClick,
}: TimeTrackerStatsCardsProps) {
  const t = useTranslations('timeTracking');
  const [isProjectBreakdownOpen, setIsProjectBreakdownOpen] = useState(false);
  const [showArchivedProjects, setShowArchivedProjects] = useState(false);

  const hoursRemaining = Math.max(0, stats.totalEstimatedHours - stats.totalActualHours);
  const progressPercent =
    stats.totalEstimatedHours > 0
      ? (stats.totalActualHours / stats.totalEstimatedHours) * 100
      : 0;

  const visibleProjects = useMemo(
    () => stats.projectBreakdown.filter((p) =>
      showArchivedProjects ? p.isArchived : !p.isArchived
    ),
    [stats.projectBreakdown, showArchivedProjects]
  );

  return (
    <div className="space-y-6">
      {/* Hours Summary */}
      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">{t('hoursSummary')}</h3>
        <div className="bg-base-100 rounded-lg shadow-md p-6">
          <div className="grid grid-cols-3 gap-6 mb-6">
            <div>
              <p className="text-sm text-gray-500 mb-1">{t('stats.estimated')}</p>
              <p className="text-3xl font-bold text-gray-900">
                {stats.totalEstimatedHours.toFixed(1)}h
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">{t('stats.actual')}</p>
              <p className="text-3xl font-bold text-primary">
                {stats.totalActualHours.toFixed(1)}h
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-500 mb-1">{t('stats.remaining')}</p>
              <p className="text-3xl font-bold text-success">
                {hoursRemaining.toFixed(1)}h
              </p>
            </div>
          </div>

          {/* Progress bar */}
          <div>
            <div className="flex justify-between text-sm text-gray-600 mb-2">
              <span className="font-medium">{t('stats.overallProgress')}</span>
              <span className="font-semibold">{progressPercent.toFixed(1)}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div
                className={`h-3 rounded-full transition-all duration-300 ${
                  progressPercent >= 100
                    ? "bg-error"
                    : progressPercent >= 80
                      ? "bg-warning"
                      : "bg-primary"
                }`}
                style={{ width: `${Math.min(100, progressPercent)}%` }}
              />
            </div>
            {progressPercent >= 100 && (
              <p className="text-xs text-error mt-1">{t('stats.overEstimatedHours')}</p>
            )}
          </div>
        </div>
      </div>

      {/* Project Breakdown */}
      {stats.projectBreakdown.length > 0 && (
        <div>
          <div className="flex items-center justify-between mb-3 gap-4">
            <button
              type="button"
              onClick={() => setIsProjectBreakdownOpen((open) => !open)}
              className="flex items-center gap-2 text-lg font-semibold text-gray-700 hover:text-primary transition-colors"
              aria-expanded={isProjectBreakdownOpen}
            >
              <svg
                className={`w-4 h-4 transition-transform ${isProjectBreakdownOpen ? 'rotate-90' : ''}`}
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
                aria-hidden="true"
              >
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
              {t('projectBreakdown')}
            </button>
            <label className="label cursor-pointer gap-2">
              <span className="label-text">{t('onlyArchivedProjects')}</span>
              <input
                type="checkbox"
                className="toggle toggle-primary toggle-sm"
                checked={showArchivedProjects}
                onChange={(e) => setShowArchivedProjects(e.target.checked)}
              />
            </label>
          </div>
          {isProjectBreakdownOpen && (
            <div className="bg-base-100 rounded-lg shadow-md p-6">
              {visibleProjects.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">
                  {t('noProjectsToShow')}
                </p>
              ) : (
              <div className="space-y-4">
                {visibleProjects.map((project) => {
                  const projectProgress =
                    project.estimatedHours > 0
                      ? (project.totalHours / project.estimatedHours) * 100
                      : 0;

                  return (
                    <div
                      key={project.projectId}
                      className={`border-l-4 border-primary pl-4 py-2 transition-colors ${
                        onProjectClick ? "cursor-pointer hover:bg-gray-50" : ""
                      } ${project.isArchived ? "opacity-60" : ""}`}
                      onClick={() => onProjectClick?.(project.projectId)}
                    >
                      <div className="flex justify-between items-start mb-2">
                        <div>
                          <p className="font-medium text-gray-900">{project.projectName}</p>
                          <p className="text-sm text-gray-500">{project.taskCount} {t('stats.tasks')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-semibold text-gray-900">
                            {project.totalHours.toFixed(1)}h
                          </p>
                          <p className="text-sm text-gray-500">
                            {t('stats.of')} {project.estimatedHours.toFixed(1)}h
                          </p>
                        </div>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                        <div
                          className={`h-2 rounded-full transition-all ${
                            projectProgress >= 100
                              ? "bg-error"
                              : projectProgress >= 80
                                ? "bg-warning"
                                : "bg-primary"
                          }`}
                          style={{ width: `${Math.min(100, projectProgress)}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * TimeTrackerStatsCards Component (Legacy - combines all sections)
 *
 * Displays comprehensive statistics for time tracking including:
 * - Active tasks, hours this week/month, active projects
 * - Hours summary with progress bar
 * - Project breakdown with individual progress bars
 */
export default function TimeTrackerStatsCards({
  stats,
  onProjectClick,
}: TimeTrackerStatsCardsProps) {
  return (
    <div className="space-y-6">
      <TimeTrackerOverview stats={stats} />
      <TimeTrackerHoursSummary stats={stats} onProjectClick={onProjectClick} />
    </div>
  );
}
