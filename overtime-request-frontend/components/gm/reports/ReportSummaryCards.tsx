"use client";

import { useTranslations } from "next-intl";
import { HoursWorkedSummary } from "@/types/reports";
import { Clock, Users, Briefcase, TrendingUp } from "lucide-react";

interface ReportSummaryCardsProps {
  summary: HoursWorkedSummary;
}

export function ReportSummaryCards({ summary }: ReportSummaryCardsProps) {
  const t = useTranslations("gm.reports.hoursWorked");

  const cards = [
    {
      label: t("totalHours"),
      value: summary.totalHours.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      icon: Clock,
    },
    {
      label: t("employees"),
      value: summary.totalEmployees.toString(),
      icon: Users,
    },
    {
      label: t("projects"),
      value: summary.totalProjects.toString(),
      icon: Briefcase,
    },
    {
      label: t("avgPerEmployee"),
      value: summary.averageHoursPerEmployee.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }),
      icon: TrendingUp,
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card) => (
        <div key={card.label} className="stat bg-base-100 rounded-lg shadow-md">
          <div className="stat-figure text-primary self-center">
            <card.icon className="w-8 h-8" />
          </div>
          <div className="stat-title">{card.label}</div>
          <div className="stat-value text-primary">{card.value}</div>
        </div>
      ))}
    </div>
  );
}
