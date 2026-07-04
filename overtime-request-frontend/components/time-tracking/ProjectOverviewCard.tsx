"use client";

import { useTranslations } from 'next-intl';

interface ProjectStats {
  projectId: string;
  projectName: string;
  totalTasks: number;
  activeTasks: number;
  archivedTasks: number;
  totalEstimatedHours: number;
  totalActualHours: number;
  activeEstimatedHours: number;
  activeActualHours: number;
  archivedEstimatedHours: number;
  archivedActualHours: number;
  progressPercent: number;
  healthStatus: 'on_track' | 'at_risk' | 'over_budget';
  teamMemberCount: number;
  // Used only when variant === 'employee': number of distinct projects
  // the employee has tasks in. Replaces the team-members tile.
  projectCount?: number;
}

interface ProjectOverviewCardProps {
  stats: ProjectStats;
  variant?: 'project' | 'employee';
  onViewProjects?: () => void;
}

function getHealthStatusConfig(status: ProjectStats['healthStatus']) {
  switch (status) {
    case 'on_track':
      return {
        label: 'onTrack',
        bgColor: 'bg-success/10',
        textColor: 'text-success',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
      };
    case 'at_risk':
      return {
        label: 'atRisk',
        bgColor: 'bg-warning/10',
        textColor: 'text-warning',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        ),
      };
    case 'over_budget':
      return {
        label: 'overBudget',
        bgColor: 'bg-error/10',
        textColor: 'text-error',
        icon: (
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        ),
      };
  }
}

export default function ProjectOverviewCard({ stats, variant = 'project', onViewProjects }: ProjectOverviewCardProps) {
  const t = useTranslations('timeTracking.projectOverview');
  const healthConfig = getHealthStatusConfig(stats.healthStatus);
  const isEmployee = variant === 'employee';

  return (
    <div className="bg-base-100 rounded-lg shadow-md p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-bold text-gray-800 dark:text-white">
            {stats.projectName}
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            {stats.projectId}
          </p>
        </div>
        <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full ${healthConfig.bgColor} ${healthConfig.textColor}`}>
          {healthConfig.icon}
          <span className="text-sm font-medium">{t(healthConfig.label)}</span>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Total Tasks — Redesigned: big active number + total/archived subtext */}
        <div className="bg-base-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
            <span className="text-sm text-gray-600 dark:text-gray-400">{t('activeTasks')}</span>
          </div>
          <div className="text-2xl font-bold text-gray-800 dark:text-white">
            {stats.activeTasks}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {stats.totalTasks} {t('total')} ({stats.archivedTasks} {t('archived')})
          </div>
        </div>

        {/* Hours — Redesigned: 3 rows (Active / Archived / Total) */}
        <div className="bg-base-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-secondary" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            <span className="text-sm text-gray-600 dark:text-gray-400">{t('hours')}</span>
          </div>
          <div className="space-y-1">
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
              <span>{t('activeHours')}</span>
              <span>{stats.activeActualHours.toFixed(1)}h / {stats.activeEstimatedHours.toFixed(1)}h</span>
            </div>
            <div className="flex justify-between text-xs text-gray-600 dark:text-gray-400">
              <span>{t('archivedHours')}</span>
              <span>{stats.archivedActualHours.toFixed(1)}h / {stats.archivedEstimatedHours.toFixed(1)}h</span>
            </div>
            <div className="flex justify-between text-sm font-bold text-gray-800 dark:text-white pt-1 border-t border-gray-300 dark:border-gray-600">
              <span>{t('totalHoursLabel')}</span>
              <span>{stats.totalActualHours.toFixed(1)}h / {stats.totalEstimatedHours.toFixed(1)}h</span>
            </div>
          </div>
        </div>

        {/* Progress — No change */}
        <div className="bg-base-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <svg className="w-5 h-5 text-accent" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
            </svg>
            <span className="text-sm text-gray-600 dark:text-gray-400">{t('progress')}</span>
          </div>
          <div className="text-2xl font-bold text-gray-800 dark:text-white">
            {stats.progressPercent.toFixed(0)}%
          </div>
          <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 mt-2">
            <div
              className={`h-2 rounded-full transition-all ${
                stats.progressPercent >= 100 ? 'bg-error' :
                stats.progressPercent >= 80 ? 'bg-warning' : 'bg-primary'
              }`}
              style={{ width: `${Math.min(100, stats.progressPercent)}%` }}
            />
          </div>
        </div>

        {/* Last tile: Team Members for project variant, Projects for employee variant */}
        <div className="bg-base-200 rounded-lg p-4">
          <div className="flex items-center justify-between gap-2 mb-2">
            <div className="flex items-center gap-2">
              {isEmployee ? (
                <svg className="w-5 h-5 text-info" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 7v10a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-6l-2-2H5a2 2 0 00-2 2z" />
                </svg>
              ) : (
                <svg className="w-5 h-5 text-info" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              )}
              <span className="text-sm text-gray-600 dark:text-gray-400">
                {isEmployee ? t('projects') : t('teamMembers')}
              </span>
            </div>
            {isEmployee && onViewProjects && (stats.projectCount ?? 0) > 0 && (
              <button
                onClick={onViewProjects}
                className="btn btn-xs btn-ghost text-info gap-1"
                aria-label={t('viewProjects')}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                <span>{t('view')}</span>
              </button>
            )}
          </div>
          <div className="text-2xl font-bold text-gray-800 dark:text-white">
            {isEmployee ? (stats.projectCount ?? 0) : stats.teamMemberCount}
          </div>
          <div className="text-xs text-gray-500 dark:text-gray-400">
            {isEmployee ? t('workingAcrossProjects') : t('workingOnProject')}
          </div>
        </div>
      </div>
    </div>
  );
}
