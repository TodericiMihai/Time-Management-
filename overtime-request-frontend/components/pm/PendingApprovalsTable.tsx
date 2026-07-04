"use client";

import { OvertimeRequest } from "@/types/overtime-request";
import { useTranslations } from "next-intl";

interface PendingApprovalsTableProps {
  requests: OvertimeRequest[];
  onApprove: (request: OvertimeRequest) => void;
  onDeny: (request: OvertimeRequest) => void;
  onViewDetails: (request: OvertimeRequest) => void;
}

export default function PendingApprovalsTable({
  requests,
  onApprove,
  onDeny,
  onViewDetails,
}: PendingApprovalsTableProps) {
  const t = useTranslations("pm");
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const truncateText = (text: string, maxLength: number = 50) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength) + "...";
  };

  if (requests.length === 0) {
    return (
      <div className="text-center py-12">
        <p className="text-gray-500 text-lg">{t("pendingApprovals.noPendingApprovals")}</p>
        <p className="text-gray-400 text-sm mt-2">{t("pendingApprovals.allProcessed")}</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {requests.map((request) => (
        <div
          key={request.id}
          className="card bg-base-100 border border-base-300 hover:shadow-lg transition-shadow"
        >
          <div className="card-body p-4">
            <div className="flex items-center justify-between gap-4">
              <div className="flex-1 min-w-0">
                {/* Header line with ID, name, and project */}
                <div className="flex items-center gap-2 mb-2 flex-wrap">
                  <span className="badge badge-sm badge-primary">#{request.id}</span>
                  <span className="font-semibold text-gray-800 text-base truncate">
                    {request.requester.displayName}
                  </span>
                  <span className="text-gray-400 text-sm">•</span>
                  <span className="text-sm text-gray-700 font-medium truncate">
                    {request.projectId}
                  </span>
                  <span className="text-gray-400 text-sm">-</span>
                  <span className="text-sm text-gray-600 truncate">
                    {request.projectName}
                  </span>
                </div>

                {/* Details line with hours and date */}
                <div className="flex items-center gap-3 text-sm text-gray-600 mb-2">
                  <span className="flex items-center gap-1">
                    <span className="font-medium text-gray-700">{t("table.estimatedHours")}:</span>
                    <span className="font-semibold text-primary">{request.estimatedHours}</span>
                  </span>
                  {request.actualHours !== null && (
                    <>
                      <span className="text-gray-400">•</span>
                      <span className="flex items-center gap-1">
                        <span className="font-medium text-gray-700">{t("table.actualHours")}:</span>
                        <span className="font-semibold text-success">{request.actualHours}</span>
                      </span>
                    </>
                  )}
                  <span className="text-gray-400">•</span>
                  <span className="flex items-center gap-1">
                    <span className="font-medium text-gray-700">{t("table.requested")}:</span>
                    <span>{formatDate(request.requestedAt)}</span>
                  </span>
                </div>

                {/* Reason */}
                <div className="text-sm text-gray-600">
                  <span className="font-medium text-gray-700">{t("table.reason")}: </span>
                  <span className="italic">{truncateText(request.userReason, 80)}</span>
                </div>
              </div>

              {/* Action buttons - right side, vertically centered */}
              <div className="flex items-center gap-2 flex-shrink-0">
                <button
                  onClick={() => onViewDetails(request)}
                  className="btn btn-sm btn-ghost gap-1"
                  title={t("table.view")}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                  {t("table.view")}
                </button>
                <button
                  onClick={() => onDeny(request)}
                  className="btn btn-sm btn-error gap-1"
                  title={t("table.deny")}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                  {t("table.deny")}
                </button>
                <button
                  onClick={() => onApprove(request)}
                  className="btn btn-sm btn-success gap-1"
                  title={t("table.approve")}
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                  {t("table.approve")}
                </button>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}
