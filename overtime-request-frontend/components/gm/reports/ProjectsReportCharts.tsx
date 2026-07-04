"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "@/lib/theme/ThemeContext";
import { ProjectsReportChartData } from "@/types/reports";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";

interface ProjectsReportChartsProps {
  chartData: ProjectsReportChartData;
}

interface ChartDataItem {
  [key: string]: string | number;
}

export function ProjectsReportCharts({
  chartData,
}: ProjectsReportChartsProps) {
  const t = useTranslations("gm.reports.projects");
  const { isDarkMode } = useTheme();

  const tickColor = isDarkMode ? "#d1d5db" : "#374151";
  const gridColor = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipBg = isDarkMode ? "#1f2937" : "#ffffff";
  const tooltipBorder = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipText = isDarkMode ? "#f3f4f6" : "#1f2937";

  const hasHoursData = chartData.hoursDistribution.length > 0;
  const hasTimeData = chartData.hoursOverTime.length > 0;
  const hasOvertimeData = chartData.overtimeByProject.length > 0;

  if (!hasHoursData && !hasTimeData && !hasOvertimeData) {
    return null;
  }

  const hoursData: ChartDataItem[] = chartData.hoursDistribution.map(
    (item) => ({
      projectName: item.projectName,
      totalHours: item.totalHours,
      teamMemberCount: item.teamMemberCount,
    })
  );

  const timeData: ChartDataItem[] = chartData.hoursOverTime.map((item) => ({
    label: item.label,
    totalHours: item.totalHours,
    projectCount: item.projectCount,
  }));

  const overtimeData: ChartDataItem[] = chartData.overtimeByProject.map(
    (item) => ({
      projectName: item.projectName,
      totalOvertimeHours: item.totalOvertimeHours,
      requestCount: item.requestCount,
    })
  );

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Hours Over Time - Bar Chart */}
      {hasTimeData && (
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h3 className="card-title text-base">{t("hoursOverTime")}</h3>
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
                      name === "projectCount"
                        ? `${value} projects`
                        : `${Number(value).toFixed(2)} hours`,
                      name === "projectCount" ? "Projects" : "Hours",
                    ]}
                  />
                  <Bar
                    dataKey="totalHours"
                    fill="#FF005E"
                    name="totalHours"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Top 10 Projects by Hours - Horizontal Bar Chart */}
      {hasHoursData && (
        <div className="card bg-base-100 shadow-md lg:col-span-2">
          <div className="card-body">
            <h3 className="card-title text-base">{t("topProjectsByHours")}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={hoursData}
                  layout="vertical"
                  margin={{ left: 20, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" tick={{ fill: tickColor }} />
                  <YAxis
                    dataKey="projectName"
                    type="category"
                    width={200}
                    tick={{ fill: tickColor, fontSize: 11 }}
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
                    dataKey="totalHours"
                    fill="#FF005E"
                    name="Hours"
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Top 10 Projects by Overtime Hours - Horizontal Bar Chart */}
      {hasOvertimeData && (
        <div className="card bg-base-100 shadow-md lg:col-span-2">
          <div className="card-body">
            <h3 className="card-title text-base">
              {t("topProjectsByOvertime")}
            </h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={overtimeData}
                  layout="vertical"
                  margin={{ left: 20, right: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
                  <XAxis type="number" tick={{ fill: tickColor }} />
                  <YAxis
                    dataKey="projectName"
                    type="category"
                    width={200}
                    tick={{ fill: tickColor, fontSize: 11 }}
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
                      "Overtime",
                    ]}
                  />
                  <Bar
                    dataKey="totalOvertimeHours"
                    fill="#f59e0b"
                    name="Overtime Hours"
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
