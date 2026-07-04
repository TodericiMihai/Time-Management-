"use client";

import { useTranslations } from 'next-intl';
import { OvertimeRequest } from "@/types/overtime-request";

interface GMHistoryTableProps {
  requests: OvertimeRequest[];
  onViewDetails: (request: OvertimeRequest) => void;
}

export default function GMHistoryTable({
  requests,
  onViewDetails,
}: GMHistoryTableProps) {
  const t = useTranslations('gm.history');

  const formatDate = (dateString: string | null) => {
    if (!dateString) return "-";
    const date = new Date(dateString);
    const day = String(date.getDate()).padStart(2, '0');
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const year = date.getFullYear();
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    return `${day}/${month}/${year} ${hours}:${minutes}`;
  };

  const getStatusBadge = (status: string) => {
    if (status === "ApprovedGM") {
      return <span className="badge badge-success">{t('statusApprovedGM')}</span>;
    }
    if (status === "DeniedGM") {
      return <span className="badge badge-error">{t('statusDeniedGM')}</span>;
    }
    return <span className="badge badge-ghost">{status}</span>;
  };

  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">{t('noHistory')}</p>
        <p className="text-gray-400 text-sm mt-2">
          {t('processedRequestsAppearHere')}
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="table table-zebra w-full">
        <thead>
          <tr>
            <th>{t('id')}</th>
            <th>{t('employee')}</th>
            <th>{t('pm')}</th>
            <th>{t('project')}</th>
            <th>{t('status')}</th>
            <th>{t('decisionDate')}</th>
            <th>{t('actions')}</th>
          </tr>
        </thead>
        <tbody>
          {requests.map((request) => (
            <tr key={request.id} className="hover">
              <td className="font-mono text-sm">#{request.id}</td>
              <td className="font-medium">{request.requester.displayName}</td>
              <td className="text-sm">{request.pm?.displayName || "N/A"}</td>
              <td>
                <div>
                  <div className="font-semibold">{request.projectName}</div>
                  <div className="text-sm text-gray-500">{request.projectId}</div>
                </div>
              </td>
              <td>{getStatusBadge(request.status)}</td>
              <td className="text-sm text-gray-600">{formatDate(request.gmDecisionAt)}</td>
              <td>
                <button
                  onClick={() => onViewDetails(request)}
                  className="btn btn-ghost btn-sm gap-1"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {t('view')}
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
