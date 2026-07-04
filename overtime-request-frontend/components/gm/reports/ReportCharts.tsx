"use client";

import { useTranslations } from "next-intl";
import { useTheme } from "@/lib/theme/ThemeContext";
import { HoursWorkedChartData } from "@/types/reports";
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

interface ReportChartsProps {
  chartData: HoursWorkedChartData;
}

const COLORS = ["#FF005E", "#FF1E8D", "#6b7280", "#3b82f6", "#22c55e"];

// Transform data for recharts compatibility
interface ChartDataItem {
  [key: string]: string | number;
}

export function ReportCharts({ chartData }: ReportChartsProps) {
  const t = useTranslations("gm.reports.hoursWorked");
  const { isDarkMode } = useTheme();

  const tickColor = isDarkMode ? "#d1d5db" : "#374151";
  const gridColor = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipBg = isDarkMode ? "#1f2937" : "#ffffff";
  const tooltipBorder = isDarkMode ? "#374151" : "#e5e7eb";
  const tooltipText = isDarkMode ? "#f3f4f6" : "#1f2937";
  const legendColor = isDarkMode ? "#d1d5db" : "#374151";

  // Check if there's any data to display
  const hasRoleData = chartData.hoursByRole.length > 0;
  const hasTimeData = chartData.hoursOverTime.length > 0;
  const hasEmployeeData = chartData.topEmployees.length > 0;

  if (!hasRoleData && !hasTimeData && !hasEmployeeData) {
    return null;
  }

  // Transform data to be compatible with recharts
  const roleData: ChartDataItem[] = chartData.hoursByRole.map((item) => ({
    role: item.role,
    totalHours: item.totalHours,
    employeeCount: item.employeeCount,
  }));

  const timeData: ChartDataItem[] = chartData.hoursOverTime.map((item) => ({
    label: item.label,
    date: item.date,
    totalHours: item.totalHours,
  }));

  const employeeData: ChartDataItem[] = chartData.topEmployees.map((item) => ({
    userId: item.userId,
    userName: item.userName,
    role: item.role,
    totalHours: item.totalHours,
  }));

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {/* Hours by Role - Pie Chart */}
      {hasRoleData && (
        <div className="card bg-base-100 shadow-md">
          <div className="card-body">
            <h3 className="card-title text-base">{t("hoursByRole")}</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={roleData}
                    dataKey="totalHours"
                    nameKey="role"
                    cx="50%"
                    cy="50%"
                    outerRadius={80}
                    label={({ name, value }) =>
                      `${name}: ${Number(value).toFixed(0)}h`
                    }
                  >
                    {roleData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={COLORS[index % COLORS.length]}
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
                    formatter={(value) => [
                      `${Number(value).toFixed(2)} hours`,
                      "Total",
                    ]}
                  />
                  <Legend wrapperStyle={{ color: legendColor }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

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
                    formatter={(value) => [
                      `${Number(value).toFixed(2)} hours`,
                      "Total",
                    ]}
                  />
                  <Bar dataKey="totalHours" fill="#FF005E" name="Hours" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* Top Employees - Horizontal Bar Chart */}
      {hasEmployeeData && (
        <div className="card bg-base-100 shadow-md lg:col-span-2">
          <div className="card-body">
            <h3 className="card-title text-base">{t("topEmployees")}</h3>
            <div className="h-80">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={employeeData}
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
                  <Bar dataKey="totalHours" fill="#FF005E" name="Hours" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
