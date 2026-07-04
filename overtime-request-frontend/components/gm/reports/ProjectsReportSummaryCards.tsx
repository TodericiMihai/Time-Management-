"use client";

import { useTranslations } from "next-intl";
import { ProjectsReportSummary } from "@/types/reports";
import {
  FolderOpen,
  FolderCheck,
  Users,
  Clock,
  Timer,
  TrendingUp,
} from "lucide-react";

interface ProjectsReportSummaryCardsProps {
  summary: ProjectsReportSummary;
}

export function ProjectsReportSummaryCards({
  summary,
}: ProjectsReportSummaryCardsProps) {
  const t = useTranslations("gm.reports.projects");

  const row1 = [
    {
      label: t("totalProjects"),
      value: summary.totalProjects.toLocaleString(),
      icon: FolderOpen,
      color: "text-primary",
    },
    {
      label: t("activeProjects"),
      value: summary.activeProjects.toLocaleString(),
      icon: FolderCheck,
      color: "text-success",
    },
    {
      label: t("totalTeamMembers"),
      value: summary.totalTeamMembers.toLocaleString(),
      icon: Users,
      color: "text-primary",
    },
  ];

  const row2 = [
    {
      label: t("totalHoursWorked"),
      value: summary.totalHoursWorked.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      icon: Clock,
      color: "text-primary",
    },
    {
      label: t("totalOvertimeHours"),
      value: summary.totalOvertimeHours.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      icon: Timer,
      color: "text-warning",
    },
    {
      label: t("avgHoursPerProject"),
      value: summary.averageHoursPerProject.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      icon: TrendingUp,
      color: "text-primary",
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
