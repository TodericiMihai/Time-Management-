'use client';

import { useTranslations } from 'next-intl';
import { EmployeeStats } from "@/types/overtime-request";

interface StatsCardsProps {
  stats: EmployeeStats;
}

export default function StatsCards({ stats }: StatsCardsProps) {
  const t = useTranslations('stats');

  return (
    <div className="space-y-4">
      {/* Request Overview */}
      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">{t('requestOverview')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Approved */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-success">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="stat-title">{t('approved')}</div>
            <div className="stat-value text-success">{stats.approved}</div>
            <div className="stat-desc">{t('approvedDesc')}</div>
          </div>

          {/* Pending */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-warning">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="stat-title">{t('pending')}</div>
            <div className="stat-value text-warning">{stats.pending}</div>
            <div className="stat-desc">{t('pendingDesc')}</div>
          </div>

          {/* Denied */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-error">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="stat-title">{t('denied')}</div>
            <div className="stat-value text-error">{stats.denied}</div>
            <div className="stat-desc">{t('deniedDesc')}</div>
          </div>

          {/* Drafts */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-gray-500">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
            </div>
            <div className="stat-title">{t('drafts')}</div>
            <div className="stat-value text-gray-500">{stats.drafts}</div>
            <div className="stat-desc">{t('draftsDesc')}</div>
          </div>
        </div>
      </div>

      {/* Hours Overview */}
      <div>
        <h3 className="text-lg font-semibold text-gray-700 mb-3">{t('hoursOverview')}</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Estimated Hours */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-primary">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
              </svg>
            </div>
            <div className="stat-title">{t('estimatedHours')}</div>
            <div className="stat-value text-primary">{stats.totalEstimatedHours.toFixed(1)}</div>
            <div className="stat-desc">{t('estimatedHoursDesc')}</div>
          </div>

          {/* Actual Hours */}
          <div className="stat bg-base-100 rounded-lg shadow-md">
            <div className="stat-figure text-accent">
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div className="stat-title">{t('actualHours')}</div>
            <div className="stat-value text-accent">{stats.totalActualHours.toFixed(1)}</div>
            <div className="stat-desc">{t('actualHoursDesc')}</div>
          </div>
        </div>
      </div>
    </div>
  );
}
