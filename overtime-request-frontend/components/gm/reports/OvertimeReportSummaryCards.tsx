"use client";

import { useTranslations } from "next-intl";
import { OvertimeReportSummary } from "@/types/reports";
import {
  ClipboardList,
  TrendingUp,
  Timer,
  CheckCircle,
  XCircle,
  Clock,
} from "lucide-react";

interface OvertimeReportSummaryCardsProps {
  summary: OvertimeReportSummary;
}

export function OvertimeReportSummaryCards({
  summary,
}: OvertimeReportSummaryCardsProps) {
  const t = useTranslations("gm.reports.overtime");

  const row1 = [
    {
      label: t("totalRequests"),
      value: summary.totalRequests.toLocaleString(),
      icon: ClipboardList,
      color: "text-primary",
    },
    {
      label: t("approvalRate"),
      value: `${summary.approvalRate.toFixed(1)}%`,
      icon: TrendingUp,
      color: "text-primary",
    },
    {
      label: t("avgTurnaround"),
      value: `${summary.averageTurnaroundDays.toFixed(1)} ${t("days")}`,
      icon: Timer,
      color: "text-primary",
    },
  ];

  const row2 = [
    {
      label: t("approvedRequests"),
      value: summary.approvedRequests.toLocaleString(),
      icon: CheckCircle,
      color: "text-success",
    },
    {
      label: t("deniedRequests"),
      value: summary.deniedRequests.toLocaleString(),
      icon: XCircle,
      color: "text-error",
    },
    {
      label: t("pendingRequests"),
      value: summary.pendingRequests.toLocaleString(),
      icon: Clock,
      color: "text-warning",
    },
  ];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {row1.map((card) => (
          <div key={card.label} className="stat bg-base-100 rounded-lg shadow-md">
            <div className={`stat-figure ${card.color}`}>
              <card.icon className="w-8 h-8" />
            </div>
            <div className="stat-title">{card.label}</div>
            <div className={`stat-value ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {row2.map((card) => (
          <div key={card.label} className="stat bg-base-100 rounded-lg shadow-md">
            <div className={`stat-figure ${card.color}`}>
              <card.icon className="w-8 h-8" />
            </div>
            <div className="stat-title">{card.label}</div>
            <div className={`stat-value ${card.color}`}>{card.value}</div>
          </div>
        ))}
      </div>
    </div>
  );
}
