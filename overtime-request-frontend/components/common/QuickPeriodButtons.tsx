"use client";

import { useTranslations } from "next-intl";

type QuickPeriod = "thisWeek" | "lastWeek" | "thisMonth" | "lastMonth";

interface QuickPeriodButtonsProps {
  startDate: string;
  endDate: string;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
}

function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1);
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function getSunday(date: Date): Date {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return sunday;
}

function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getQuickPeriodRange(period: QuickPeriod): { start: string; end: string } {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (period) {
    case "thisWeek": {
      return { start: formatDate(getMonday(today)), end: formatDate(getSunday(today)) };
    }
    case "lastWeek": {
      const lastWeek = new Date(today);
      lastWeek.setDate(today.getDate() - 7);
      return { start: formatDate(getMonday(lastWeek)), end: formatDate(getSunday(lastWeek)) };
    }
    case "thisMonth": {
      const firstDay = new Date(today.getFullYear(), today.getMonth(), 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth() + 1, 0);
      return { start: formatDate(firstDay), end: formatDate(lastDay) };
    }
    case "lastMonth": {
      const firstDay = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastDay = new Date(today.getFullYear(), today.getMonth(), 0);
      return { start: formatDate(firstDay), end: formatDate(lastDay) };
    }
  }
}

function getActiveQuickPeriod(start: string, end: string): QuickPeriod | null {
  const periods: QuickPeriod[] = ["thisWeek", "lastWeek", "thisMonth", "lastMonth"];
  for (const period of periods) {
    const range = getQuickPeriodRange(period);
    if (range.start === start && range.end === end) return period;
  }
  return null;
}

export default function QuickPeriodButtons({
  startDate,
  endDate,
  setStartDate,
  setEndDate,
}: QuickPeriodButtonsProps) {
  const t = useTranslations("common.quickPeriods");

  const active = getActiveQuickPeriod(startDate, endDate);

  const handleClick = (period: QuickPeriod) => {
    const range = getQuickPeriodRange(period);
    setStartDate(range.start);
    setEndDate(range.end);
  };

  const periods: { id: QuickPeriod; label: string }[] = [
    { id: "thisWeek", label: t("thisWeek") },
    { id: "lastWeek", label: t("lastWeek") },
    { id: "thisMonth", label: t("thisMonth") },
    { id: "lastMonth", label: t("lastMonth") },
  ];

  return (
    <div className="flex flex-wrap gap-2">
      {periods.map((p) => (
        <button
          key={p.id}
          type="button"
          onClick={() => handleClick(p.id)}
          aria-pressed={active === p.id}
          className={`btn btn-sm ${active === p.id ? "btn-primary" : "btn-outline"}`}
        >
          {p.label}
        </button>
      ))}
    </div>
  );
}
