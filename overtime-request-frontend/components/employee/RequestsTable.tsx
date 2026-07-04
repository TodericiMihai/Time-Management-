'use client';

import { useTranslations } from 'next-intl';
import { OvertimeRequest, RequestStatus } from "@/types/overtime-request";

interface RequestsTableProps {
  requests: OvertimeRequest[];
  onViewRequest: (request: OvertimeRequest) => void;
}

function getStatusBadge(status: RequestStatus, t: (key: string) => string) {
  const badges = {
    Draft: <span className="badge badge-ghost">{t('statusDraft')}</span>,
    PendingPM: <span className="badge badge-warning gap-1">
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="8" />
      </svg>
      {t('statusPendingPM')}
    </span>,
    ApprovedPM: <span className="badge badge-info">{t('statusApprovedPM')}</span>,
    DeniedPM: <span className="badge badge-error">{t('statusDeniedPM')}</span>,
    PendingGM: <span className="badge badge-warning gap-1">
      <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20">
        <circle cx="10" cy="10" r="8" />
      </svg>
      {t('statusPendingGM')}
    </span>,
    ApprovedGM: <span className="badge badge-success">{t('statusApproved')}</span>,
    DeniedGM: <span className="badge badge-error">{t('statusDeniedGM')}</span>,
    Cancelled: <span className="badge badge-neutral">{t('statusCancelled')}</span>,
  };
  return badges[status];
}

export default function RequestsTable({ requests, onViewRequest }: RequestsTableProps) {
  const t = useTranslations('employee.requestsTable');
  const tCommon = useTranslations('common');

  return (
    <div className="overflow-x-auto" role="region" aria-label={t('id')}>
      <table className="table table-zebra w-full" aria-label="Overtime requests">
        <thead>
          <tr>
            <th>{t('id')}</th>
            <th>{t('project')}</th>
            <th>{t('estimatedHours')}</th>
            <th>{t('actualHours')}</th>
            <th>{t('status')}</th>
            <th>{t('requested')}</th>
            <th>{t('lastUpdated')}</th>
            <th>{t('actions')}</th>
          </tr>
        </thead>
        <tbody>
          {requests.length === 0 ? (
            <tr>
              <td colSpan={8} className="text-center py-8 text-gray-500">
                {t('noRequests')}
              </td>
            </tr>
          ) : (
            requests.map((request) => (
              <tr key={request.id} className="hover">
                <td className="font-mono text-sm">#{request.id}</td>
                <td>
                  <div>
                    <div className="font-semibold">{request.projectName}</div>
                    <div className="text-sm text-gray-500">{request.projectId}</div>
                  </div>
                </td>
                <td>
                  <span className="font-semibold">{request.estimatedHours.toFixed(1)}</span>
                  <span className="text-sm text-gray-500"> {tCommon('hours')}</span>
                </td>
                <td>
                  {request.actualHours !== null ? (
                    <>
                      <span className="font-semibold">{request.actualHours.toFixed(1)}</span>
                      <span className="text-sm text-gray-500"> {tCommon('hours')}</span>
                    </>
                  ) : (
                    <span className="text-gray-400">-</span>
                  )}
                </td>
                <td className="whitespace-nowrap">{getStatusBadge(request.status, t)}</td>
                <td className="text-sm text-gray-600">
                  <div>{new Date(request.requestedAt).toLocaleDateString()}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(request.requestedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>
                <td className="text-sm text-gray-600">
                  <div>{new Date(request.lastUpdatedAt).toLocaleDateString()}</div>
                  <div className="text-xs text-gray-500">
                    {new Date(request.lastUpdatedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                  </div>
                </td>
                <td>
                  <button
                    onClick={() => onViewRequest(request)}
                    className="btn btn-ghost btn-sm gap-1"
                    aria-label={`${tCommon('view')} request #${request.id}`}
                  >
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                    </svg>
                    {tCommon('view')}
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
