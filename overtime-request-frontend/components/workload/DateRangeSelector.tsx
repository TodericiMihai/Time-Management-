"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

interface DateRange {
  start: string;
  end: string;
}

interface DateRangeSelectorProps {
  value: DateRange;
  onChange: (range: DateRange) => void;
}

type QuickPeriod = "thisWeek" | "lastWeek" | "thisMonth" | "lastMonth";

/**
 * Get the start of the week (Monday) for a given date
 */
function getMonday(date: Date): Date {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Adjust for Sunday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

/**
 * Get the end of the week (Sunday) for a given date
 */
function getSunday(date: Date): Date {
  const monday = getMonday(date);
  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  return sunday;
}

/**
 * Format date as YYYY-MM-DD for input[type="date"]
 */
function formatDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

/**
 * Calculate date range for quick periods
 */
function getQuickPeriodRange(period: QuickPeriod): DateRange {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  switch (period) {
    case "thisWeek": {
      const monday = getMonday(today);
      const sunday = getSunday(today);
      return { start: formatDate(monday), end: formatDate(sunday) };
    }
    case "lastWeek": {
      const lastWeek = new Date(today);
      lastWeek.setDate(today.getDate() - 7);
      const monday = getMonday(lastWeek);
      const sunday = getSunday(lastWeek);
      return { start: formatDate(monday), end: formatDate(sunday) };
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

/**
 * Check if current range matches a quick period
 */
function getActiveQuickPeriod(range: DateRange): QuickPeriod | null {
  const periods: QuickPeriod[] = ["thisWeek", "lastWeek", "thisMonth", "lastMonth"];
  for (const period of periods) {
    const periodRange = getQuickPeriodRange(period);
    if (periodRange.start === range.start && periodRange.end === range.end) {
      return period;
    }
  }
  return null;
}

/**
 * Get current week range as default
 */
export function getCurrentWeekRange(): DateRange {
  return getQuickPeriodRange("thisWeek");
}

/**
 * DateRangeSelector Component
 *
 * Provides quick period buttons (This Week, Last Week, etc.) and custom date inputs
 */
export default function DateRangeSelector({ value, onChange }: DateRangeSelectorProps) {
  const t = useTranslations("workload.dateRange");
  const tQuick = useTranslations("common.quickPeriods");
  const [customStart, setCustomStart] = useState(value.start);
  const [customEnd, setCustomEnd] = useState(value.end);

  const activeQuickPeriod = getActiveQuickPeriod(value);

  const handleQuickPeriod = (period: QuickPeriod) => {
    const range = getQuickPeriodRange(period);
    setCustomStart(range.start);
    setCustomEnd(range.end);
    onChange(range);
  };

  const handleApplyCustomRange = () => {
    if (customStart && customEnd) {
      onChange({ start: customStart, end: customEnd });
    }
  };

  const quickPeriods: { id: QuickPeriod; label: string }[] = [
    { id: "thisWeek", label: tQuick("thisWeek") },
    { id: "lastWeek", label: tQuick("lastWeek") },
    { id: "thisMonth", label: tQuick("thisMonth") },
    { id: "lastMonth", label: tQuick("lastMonth") },
  ];

  return (
    <div className="flex flex-col gap-4">
      {/* Quick Period Buttons */}
      <div className="flex flex-wrap gap-2">
        {quickPeriods.map((period) => (
          <button
            key={period.id}
            onClick={() => handleQuickPeriod(period.id)}
            aria-pressed={activeQuickPeriod === period.id}
            className={`btn btn-sm ${
              activeQuickPeriod === period.id
                ? "btn-primary"
                : "btn-outline"
            }`}
          >
            {period.label}
          </button>
        ))}
      </div>

      {/* Custom Date Range */}
      <div className="flex flex-wrap items-end gap-3">
        <div className="form-control">
          <label className="label">
            <span className="label-text text-sm">{t("startDate")}</span>
          </label>
          <input
            type="date"
            value={customStart}
            onChange={(e) => setCustomStart(e.target.value)}
            className="input input-bordered input-sm w-40"
          />
        </div>
        <div className="form-control">
          <label className="label">
            <span className="label-text text-sm">{t("endDate")}</span>
          </label>
          <input
            type="date"
            value={customEnd}
            min={customStart}
            onChange={(e) => setCustomEnd(e.target.value)}
            className="input input-bordered input-sm w-40"
          />
        </div>
        <button
          onClick={handleApplyCustomRange}
          disabled={!customStart || !customEnd || customEnd < customStart}
          className="btn btn-primary btn-sm"
        >
          {t("apply")}
        </button>
      </div>
    </div>
  );
}
