"use client";

import { GMStatistics } from "@/types/gm";
import { useState } from "react";
import { useTranslations } from 'next-intl';
import GMEmployeeStatsModal from "./GMEmployeeStatsModal";
import GMProjectStatsModal from "./GMProjectStatsModal";

interface GMStatsCardsProps {
  stats: GMStatistics;
  gmId: number;
}

export default function GMStatsCards({ stats, gmId }: GMStatsCardsProps) {
  const [showEmployeeModal, setShowEmployeeModal] = useState(false);
  const [showProjectModal, setShowProjectModal] = useState(false);
  const t = useTranslations('gm.stats');

  return (
    <>
      <div className="bg-base-100 rounded-lg shadow-md p-6 mb-8">
        <h2 className="text-2xl font-bold text-gray-800 mb-6">📊 {t('globalStatistics')}</h2>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-title">{t('totalEmployees')}</div>
            <div className="stat-value text-primary">{stats.totalEmployees}</div>
          </div>

          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-title">{t('pendingApprovals')}</div>
            <div className="stat-value text-warning">{stats.pendingApprovals}</div>
          </div>

          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-title">{t('thisMonthTotalHours')}</div>
            <div className="stat-value text-success">{stats.thisMonthTotalHours.toFixed(1)}</div>
          </div>

          <div className="stat bg-base-200 rounded-lg">
            <div className="stat-title">{t('activeProjects')}</div>
            <div className="stat-value text-info">{stats.activeProjects}</div>
          </div>
        </div>

        {/* Employee and Project Breakdowns */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Employee Breakdown */}
          {stats.employeeBreakdowns.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-700">
                  {t('employeeStats')}
                </h3>
                <div className="flex gap-2">
                  <button
                    className="btn btn-sm btn-outline btn-primary"
                    onClick={() => setShowEmployeeModal(true)}
                  >
                    {t('viewAll')}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>{t('employee')}</th>
                      <th>{t('pending')}</th>
                      <th>{t('approved')}</th>
                      <th>{t('estimatedHrs')}</th>
                      <th>{t('approvedHrs')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.employeeBreakdowns.map((employee) => (
                      <tr key={employee.employeeId}>
                        <td className="font-medium">{employee.employeeName}</td>
                        <td>
                          <span className="badge badge-warning">
                            {employee.pendingCount}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-success">
                            {employee.approvedCount}
                          </span>
                        </td>
                        <td className="font-semibold">{employee.totalEstimatedHours.toFixed(1)}</td>
                        <td className="font-semibold text-success">{employee.totalApprovedHours.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Project Breakdown */}
          {stats.projectBreakdowns.length > 0 && (
            <div>
              <div className="flex justify-between items-center mb-3">
                <h3 className="text-lg font-semibold text-gray-700">
                  {t('projectStats')}
                </h3>
                <div className="flex gap-2">
                  <button
                    className="btn btn-sm btn-outline btn-primary"
                    onClick={() => setShowProjectModal(true)}
                  >
                    {t('viewAll')}
                  </button>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="table table-zebra w-full">
                  <thead>
                    <tr>
                      <th>{t('project')}</th>
                      <th>{t('requests')}</th>
                      <th>{t('approved')}</th>
                      <th>{t('totalHrs')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {stats.projectBreakdowns.map((project) => (
                      <tr key={project.projectId}>
                        <td>
                          <div className="font-medium">{project.projectId}</div>
                          <div className="text-xs text-gray-500">{project.projectName}</div>
                        </td>
                        <td>
                          <span className="badge badge-ghost">
                            {project.requestCount}
                          </span>
                        </td>
                        <td>
                          <span className="badge badge-success">
                            {project.approvedCount}
                          </span>
                        </td>
                        <td className="font-semibold">{project.totalHours.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modals */}
      <GMEmployeeStatsModal
        isOpen={showEmployeeModal}
        onClose={() => setShowEmployeeModal(false)}
        gmId={gmId}
      />
      <GMProjectStatsModal
        isOpen={showProjectModal}
        onClose={() => setShowProjectModal(false)}
        gmId={gmId}
      />
    </>
  );
}
