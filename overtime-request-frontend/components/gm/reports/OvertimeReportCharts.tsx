"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "@/lib/theme/ThemeContext";
import { OvertimeReportChartData } from "@/types/reports";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

interface OvertimeReportChartsProps {
  chartData: OvertimeReportChartData;
}

const STATUS_COLORS: Record<string, string> = {
  ApprovedGM: "#22c55e",
  ApprovedPM: "#06b6d4",
  PendingPM: "#f59e0b",
  PendingGM: "#f97316",
  DeniedPM: "#f43f5e",
  DeniedGM: "#dc2626",
};

interface ChartDataItem {
  [key: string]: string | number;
}

export function OvertimeReportCharts({
  chartData,
}: OvertimeReportChartsProps) {
  const t = useTranslations("gm.reports.overtime");

  const STATUS_LABELS: Record<string, string> = {
    ApprovedGM: t("chartStatusApprovedGM"),
    DeniedPM: t("chartStatusDeniedPM"),
    DeniedGM: t("chartStatusDeniedGM"),
    PendingPM: t("chartStatusPendingPM"),
    PendingGM: t("chartStatusPendingGM"),
    ApprovedPM: t("chartStatusApprovedPM"),
  };
  const { isDarkMode } = useTheme();

  const tickColor = isDarkMode ? "#d1d5db" : "#374151";
  const gridColor = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipBg = isDarkMode ? "#1f2937" : "#ffffff";
  const tooltipBorder = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipText = isDarkMode ? "#f3f4f6" : "#1f2937";
  const legendColor = isDarkMode ? "#d1d5db" : "#374151";

  const hasStatusData = chartData.statusDistribution.length > 0;
  const hasTimeData = chartData.overtimeOverTime.length > 0;
  const hasRequesterData = chartData.topRequesters.length > 0;

  if (!hasStatusData && !hasTimeData && !hasRequesterData) {
    return null;
  }

  const statusData: ChartDataItem[] = chartData.statusDistribution.map(
    (item) => ({
      name: STATUS_LABELS[item.status] ?? item.status,
      status: item.status,
      count: item.count,
    })
  );

  const timeData: ChartDataItem[] = chartData.overtimeOverTime.map((item) => ({
    label: item.label,
    requestCount: item.requestCount,
    totalHours: item.totalHours,
  }));

  const requesterData: ChartDataItem[] = chartData.topRequesters.map(
    (item) => ({
      userName: item.userName,
      totalOvertimeHours: item.totalOvertimeHours,
      requestCount: item.requestCount,
    })
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Status Distribution - Pie Chart */}
      {hasStatusData && (
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h3 className="card-title text-base">
              {t("statusDistribution")}
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart margin={{ top: 20, bottom: 10 }}>
                  <Pie
                    data={statusData}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="45%"
                    outerRadius={80}
                    label={({ name, value }) => `${name}: ${value}`}
                  >
                    {statusData.map((item, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={
                          STATUS_COLORS[item.status as string] ?? "#6b7280"
                        }
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: "8px",
                      color: tooltipText,
                    }}
                    labelStyle={{ color: tooltipText }}
                    itemStyle={{ color: tooltipText }}
                    formatter={(value) => [`${value} ${t("requests")}`, t("totalRequests")]}
                  />
                  <Legend wrapperStyle={{ color: legendColor }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Overtime Over Time - Bar Chart */}
      {hasTimeData && (
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h3 className="card-title text-base">{t("overtimeOverTime")}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={timeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis dataKey="label" tick={{ fill: tickColor }} />
                  <YAxis tick={{ fill: tickColor }} />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: "8px",
                      color: tooltipText,
                    }}
                    labelStyle={{ color: tooltipText }}
                    itemStyle={{ color: tooltipText }}
                    formatter={(value, name) => [
                      name === "requestCount"
                        ? `${value} ${t("requests")}`
                        : `${Number(value).toFixed(2)} ${t("hours")}`,
                      name === "requestCount" ? t("totalRequests") : t("hours"),
                    ]}
                  />
                  <Bar
                    dataKey="requestCount"
                    fill="#FF005E"
                    name="requestCount"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Top 10 Requesters - Horizontal Bar Chart */}
      {hasRequesterData && (
        <div className="card bg-base-100 shadow-md lg:col-span-2">
          <div className="card-body">
            <h3 className="card-title text-base">{t("topRequesters")}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={requesterData}
                  layout="vertical"
                  margin={{ left: 20, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" tick={{ fill: tickColor }} />
                  <YAxis
                    dataKey="userName"
                    type="category"
                    width={140}
                    tick={{ fill: tickColor, fontSize: 13 }}
                    tickLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: "8px",
                      color: tooltipText,
                    }}
                    labelStyle={{ color: tooltipText }}
                    itemStyle={{ color: tooltipText }}
                    formatter={(value) => [
                      `${Number(value).toFixed(2)} hours`,
                      "Total",
                    ]}
                  />
                  <Bar
                    dataKey="totalOvertimeHours"
                    fill="#FF005E"
                    name={t("hours")}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
