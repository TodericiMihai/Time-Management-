"use client";

import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from "next-intl";
import { TaskSummary } from "@/types/time-tracking";
import { ReportPeriod } from "@/types/reports";
import { isNonWorkingDay } from "@/lib/utils/holidays-ro";
import { NonWorkingDayGrid, NonWorkingDayOverlay } from "./NonWorkingDayLayers";

interface GanttChartProps {
  projectName: string;
  projectCode: string;
  tasks: TaskSummary[];
  period: ReportPeriod;
  startDate: string;
  endDate: string;
}

// Status-based colors for task bars (strong = filled portion, light = empty portion)
// API may return status as string ("ToDo") or number (0, 1, 2)
const STATUS_COLORS: Record<string | number, string> = {
  ToDo: "bg-info",
  InProgress: "bg-warning",
  Completed: "bg-success",
  0: "bg-info",
  1: "bg-warning",
  2: "bg-success",
};

const STATUS_COLORS_LIGHT: Record<string | number, string> = {
  ToDo: "bg-info/25",
  InProgress: "bg-warning/25",
  Completed: "bg-success/25",
  0: "bg-info/25",
  1: "bg-warning/25",
  2: "bg-success/25",
};


function generateTimeColumns(
  start: string,
  end: string,
  period: ReportPeriod
): { label: string; start: Date; end: Date; nonWorking?: boolean }[] {
  const columns: { label: string; start: Date; end: Date; nonWorking?: boolean }[] = [];
  const startDate = new Date(start);
  const endDate = new Date(end);

  // Normalize to start of day
  startDate.setHours(0, 0, 0, 0);
  endDate.setHours(23, 59, 59, 999);

  if (period === "day") {
    const current = new Date(startDate);
    while (current <= endDate) {
      const colStart = new Date(current);
      const colEnd = new Date(current);
      colEnd.setHours(23, 59, 59, 999);
      columns.push({
        label: current.toLocaleDateString(undefined, { day: "2-digit", month: "short" }),
        start: colStart,
        end: colEnd,
        nonWorking: isNonWorkingDay(current),
      });
      current.setDate(current.getDate() + 1);
    }
  } else if (period === "week") {
    const current = new Date(startDate);
    // Align to Monday
    const day = current.getDay();
    const diff = day === 0 ? -6 : 1 - day;
    current.setDate(current.getDate() + diff);
    while (current <= endDate) {
      const colStart = new Date(current);
      const colEnd = new Date(current);
      colEnd.setDate(colEnd.getDate() + 6);
      colEnd.setHours(23, 59, 59, 999);
      const weekLabel = `${colStart.toLocaleDateString(undefined, { day: "2-digit", month: "short" })}`;
      columns.push({ label: weekLabel, start: colStart, end: colEnd });
      current.setDate(current.getDate() + 7);
    }
  } else if (period === "month") {
    const current = new Date(startDate.getFullYear(), startDate.getMonth(), 1);
    while (current <= endDate) {
      const colStart = new Date(current);
      const colEnd = new Date(current.getFullYear(), current.getMonth() + 1, 0, 23, 59, 59, 999);
      columns.push({
        label: current.toLocaleDateString(undefined, { month: "short", year: "numeric" }),
        start: colStart,
        end: colEnd,
      });
      current.setMonth(current.getMonth() + 1);
    }
  } else if (period === "year") {
    const current = new Date(startDate.getFullYear(), 0, 1);
    while (current <= endDate) {
      const colStart = new Date(current);
      const colEnd = new Date(current.getFullYear(), 11, 31, 23, 59, 59, 999);
      columns.push({
        label: current.getFullYear().toString(),
        start: colStart,
        end: colEnd,
      });
      current.setFullYear(current.getFullYear() + 1);
    }
  }

  return columns;
}

function computeBarPosition(
  taskStart: Date,
  taskEnd: Date,
  columns: { start: Date; end: Date }[]
): { leftPercent: number; widthPercent: number } | null {
  if (columns.length === 0) return null;

  const gridStart = columns[0].start.getTime();
  const gridEnd = columns[columns.length - 1].end.getTime();
  const totalSpan = gridEnd - gridStart;

  if (totalSpan <= 0) return null;

  const barStart = Math.max(taskStart.getTime(), gridStart);
  const barEnd = Math.min(taskEnd.getTime(), gridEnd);

  if (barStart >= barEnd) return null;

  const leftPercent = ((barStart - gridStart) / totalSpan) * 100;
  const widthPercent = ((barEnd - barStart) / totalSpan) * 100;

  return { leftPercent, widthPercent: Math.max(widthPercent, 0.5) };
}

function TaskTooltip({
  task,
  statusColor,
  lightColor,
  pct,
  mouseX,
  anchorRef,
}: {
  task: TaskSummary;
  statusColor: string;
  lightColor: string;
  pct: number;
  mouseX: number;
  anchorRef: React.RefObject<HTMLDivElement | null>;
}) {
  const t = useTranslations("gantt.tooltip");
  const tooltipRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ top: number; left: number } | null>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    if (!anchorRef.current || !tooltipRef.current) return;

    requestAnimationFrame(() => {
      if (!anchorRef.current || !tooltipRef.current) return;
      const rect = anchorRef.current.getBoundingClientRect();
      const tooltipW = tooltipRef.current.offsetWidth;
      const tooltipH = tooltipRef.current.offsetHeight;
      const vw = window.innerWidth;

      // Find the sticky column right edge so tooltip doesn't overlap it
      const stickyCol = anchorRef.current.closest("[role='row']")?.querySelector("[role='rowheader']");
      const minLeft = stickyCol ? stickyCol.getBoundingClientRect().right + 4 : 8;

      // Clamp the visible portion of the bar (between sticky col and viewport right)
      const visibleLeft = Math.max(rect.left, minLeft);
      const visibleRight = Math.min(rect.right, vw - 8);

      // Use mouse X position clamped to the visible bar area for horizontal centering
      const anchorX = Math.max(visibleLeft, Math.min(mouseX, visibleRight));

      let left = anchorX - tooltipW / 2;
      if (left < minLeft) left = minLeft;
      if (left + tooltipW > vw - 8) left = vw - tooltipW - 8;

      let top = rect.top - tooltipH - 10;
      let isFlipped = false;
      if (top < 8) {
        top = rect.bottom + 10;
        isFlipped = true;
      }

      setFlipped(isFlipped);
      setPos({ top, left });
    });
  }, [anchorRef, mouseX]);

  return createPortal(
    <div
      ref={tooltipRef}
      style={{
        position: "fixed",
        top: pos ? `${pos.top}px` : "-9999px",
        left: pos ? `${pos.left}px` : "0",
        maxWidth: "min(340px, calc(100vw - 16px))",
        zIndex: 9999,
        pointerEvents: "none",
      }}
    >
      <div className="bg-base-300 text-base-content rounded-xl shadow-2xl px-5 py-4 border border-base-content/10 relative">
        <div className="font-bold text-lg mb-3 break-words">{task.taskName}</div>

        <div className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm mb-3">
          <div className="text-base-content/50">{t("status")}</div>
          <div className="flex items-center gap-2">
            <span className={`inline-block w-3 h-3 rounded-full ${statusColor}`} />
            <span className="font-medium">{task.statusDisplay}</span>
          </div>

          <div className="text-base-content/50">{t("priority")}</div>
          <div className="font-medium">{task.priorityDisplay}</div>

          <div className="text-base-content/50">{t("dates")}</div>
          <div>{task.startDate.split("T")[0]} → {task.endDate.split("T")[0]}</div>

          <div className="text-base-content/50">{t("hours")}</div>
          <div className="font-medium">{task.actualHours}h / {task.estimatedHours}h</div>
        </div>

        {/* Progress bar — only show for In Progress tasks */}
        {((task.status as string | number) === "InProgress" || (task.status as string | number) === 1) && (
          <div className="pt-3 border-t border-base-content/10">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-sm text-base-content/50">{t("progress")}</span>
              <span className="text-sm font-bold">{pct.toFixed(0)}%</span>
            </div>
            <div className={`w-full rounded-full h-3 ${lightColor}`}>
              <div
                className={`h-3 rounded-full ${statusColor} transition-all`}
                style={{ width: `${pct}%`, minWidth: pct > 0 ? "4px" : "0px" }}
              />
            </div>
          </div>
        )}

        {/* Arrow */}
        {flipped ? (
          <div className="absolute bottom-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-b-[8px] border-transparent border-b-base-300" />
        ) : (
          <div className="absolute top-full left-1/2 -translate-x-1/2 w-0 h-0 border-l-[8px] border-r-[8px] border-t-[8px] border-transparent border-t-base-300" />
        )}
      </div>
    </div>,
    document.body
  );
}

const BAR_HEIGHT = 28;
const BAR_GAP = 4;

function TaskBar({
  task,
  leftPercent,
  widthPercent,
  statusColor,
  lane,
}: {
  task: TaskSummary;
  leftPercent: number;
  widthPercent: number;
  statusColor: string;
  lane: number;
}) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [mouseX, setMouseX] = useState(0);
  const barRef = useRef<HTMLDivElement | null>(null);

  // Hide tooltip when the scrollable container scrolls (drag-to-scroll or wheel)
  useEffect(() => {
    if (!showTooltip) return;
    const scrollable = barRef.current?.closest(".overflow-x-auto");
    if (!scrollable) return;
    const hide = () => setShowTooltip(false);
    scrollable.addEventListener("scroll", hide, { passive: true });
    return () => scrollable.removeEventListener("scroll", hide);
  }, [showTooltip]);

  const pct = Math.min(task.percentComplete, 100);
  const lightColor = STATUS_COLORS_LIGHT[task.status] || "bg-primary/25";

  // ToDo and Completed show full strong color bar
  // InProgress: split fill (strong for done, faded for remaining). If 0% → all faded. If 100% → all strong.
  const statusVal = task.status as string | number;
  const isInProgress = statusVal === "InProgress" || statusVal === 1;
  const showSplit = isInProgress;

  const topOffset = 6 + lane * (BAR_HEIGHT + BAR_GAP);

  return (
    <div
      ref={barRef}
      className="absolute group"
      role="button"
      tabIndex={0}
      aria-label={`${task.taskName} — ${task.statusDisplay}, ${task.startDate.split("T")[0]} → ${task.endDate.split("T")[0]}`}
      style={{
        left: `${leftPercent}%`,
        width: `${widthPercent}%`,
        top: `${topOffset}px`,
        height: `${BAR_HEIGHT}px`,
        minWidth: "8px",
        zIndex: showTooltip ? 20 : 1,
      }}
      onMouseEnter={(e: React.MouseEvent) => { setMouseX(e.clientX); setShowTooltip(true); }}
      onMouseLeave={() => setShowTooltip(false)}
      onFocus={() => setShowTooltip(true)}
      onBlur={() => setShowTooltip(false)}
    >
      {showSplit ? (
        /* In Progress: light background with strong fill for completed portion */
        <div
          className={`w-full h-full rounded-full ${lightColor} overflow-hidden cursor-pointer shadow-sm border border-base-content/5 hover:border-base-content/15 transition-all`}
        >
          {pct > 0 && (
            <div
              className={`h-full rounded-full ${statusColor} transition-all`}
              style={{ width: `${pct}%`, minWidth: "4px" }}
            />
          )}
        </div>
      ) : (
        /* ToDo / Completed / 0% or 100% InProgress: full strong color */
        <div
          className={`w-full h-full rounded-full ${statusColor} cursor-pointer shadow-sm border border-base-content/5 hover:border-base-content/15 transition-all`}
        />
      )}

      {/* Tooltip on hover — rendered via portal to avoid overflow clipping */}
      {showTooltip && (
        <TaskTooltip
          task={task}
          statusColor={statusColor}
          lightColor={lightColor}
          pct={pct}
          mouseX={mouseX}
          anchorRef={barRef}
        />
      )}
    </div>
  );
}

export default function GanttChart({
  projectName,
  projectCode,
  tasks,
  period,
  startDate,
  endDate,
}: GanttChartProps) {
  const t = useTranslations("gantt");

  const columns = useMemo(
    () => generateTimeColumns(startDate, endDate, period),
    [startDate, endDate, period]
  );

  // Group tasks by employee and assign lanes for overlapping tasks
  const employeeRows = useMemo(() => {
    const map = new Map<number, { userName: string; tasks: TaskSummary[] }>();
    for (const task of tasks) {
      if (!map.has(task.userId)) {
        map.set(task.userId, { userName: task.userName, tasks: [] });
      }
      map.get(task.userId)?.tasks.push(task);
    }
    // Sort tasks within each employee by start date
    for (const entry of map.values()) {
      entry.tasks.sort(
        (a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime()
      );
    }

    // Compute lanes for each employee
    return Array.from(map.entries())
      .sort((a, b) => a[1].userName.localeCompare(b[1].userName))
      .map(([userId, entry]) => {
        const lanes: { endTime: number }[] = [];
        const taskLanes: { task: TaskSummary; lane: number }[] = [];

        for (const task of entry.tasks) {
          const taskStart = new Date(task.startDate).getTime();
          const taskEnd = new Date(task.endDate).getTime();

          // Find the first lane where the task doesn't overlap
          let assigned = -1;
          for (let i = 0; i < lanes.length; i++) {
            if (taskStart > lanes[i].endTime) {
              assigned = i;
              lanes[i].endTime = taskEnd;
              break;
            }
          }
          if (assigned === -1) {
            assigned = lanes.length;
            lanes.push({ endTime: taskEnd });
          }

          taskLanes.push({ task, lane: assigned });
        }

        return {
          userId,
          userName: entry.userName,
          taskLanes,
          laneCount: Math.max(lanes.length, 1),
        };
      });
  }, [tasks]);

  if (columns.length === 0 || employeeRows.length === 0) {
    return null;
  }

  const employeeLabelWidth = "180px";

  // Drag-to-scroll
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const isDragging = useRef(false);
  const dragStartX = useRef(0);
  const scrollStartX = useRef(0);

  const handleMouseDown = useCallback((e: MouseEvent) => {
    const el = scrollRef.current;
    if (!el) return;
    isDragging.current = true;
    dragStartX.current = e.clientX;
    scrollStartX.current = el.scrollLeft;
    el.style.cursor = "grabbing";
    el.style.userSelect = "none";
  }, []);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!isDragging.current || !scrollRef.current) return;
    const dx = e.clientX - dragStartX.current;
    scrollRef.current.scrollLeft = scrollStartX.current - dx;
  }, []);

  const handleMouseUp = useCallback(() => {
    isDragging.current = false;
    if (scrollRef.current) {
      scrollRef.current.style.cursor = "grab";
      scrollRef.current.style.userSelect = "";
    }
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.addEventListener("mousedown", handleMouseDown);
    el.addEventListener("mousemove", handleMouseMove);
    el.addEventListener("mouseup", handleMouseUp);
    el.addEventListener("mouseleave", handleMouseUp);
    return () => {
      el.removeEventListener("mousedown", handleMouseDown);
      el.removeEventListener("mousemove", handleMouseMove);
      el.removeEventListener("mouseup", handleMouseUp);
      el.removeEventListener("mouseleave", handleMouseUp);
    };
  }, [handleMouseDown, handleMouseMove, handleMouseUp]);

  return (
    <div className="card bg-base-100 shadow-md mb-6">
      <div className="card-body p-4">
        {/* Project Title */}
        <div className="flex items-center gap-2 mb-3">
          <div className="badge badge-primary badge-lg font-bold">{projectCode}</div>
          <h3 className="font-semibold text-lg">{projectName}</h3>
          <span className="text-sm text-base-content/50">
            ({employeeRows.length} {t("employees")}, {tasks.length} {t("tasks")})
          </span>
        </div>

        {/* Gantt Grid */}
        <div ref={scrollRef} className="overflow-x-auto cursor-grab" role="region" aria-label={`${t("title")} — ${projectName}`}>
          <div role="grid" aria-label={projectName} style={{ minWidth: columns.length > 10 ? `${columns.length * 60 + 180}px` : "100%" }}>
            {/* Header Row - Time Columns */}
            <div className="flex border-b border-base-300" role="row">
              <div
                className="flex-shrink-0 font-medium text-sm text-base-content/70 px-2 py-2 border-r border-base-300 bg-base-100 sticky left-0 z-[3]"
                style={{ width: employeeLabelWidth, minWidth: employeeLabelWidth }}
                role="columnheader"
              >
                {t("employee")}
              </div>
              <div className="flex-1 flex">
                {columns.map((col) => (
                  <div
                    key={col.label}
                    className={`flex-1 text-center text-xs font-medium px-1 py-2 border-r border-base-300 last:border-r-0 truncate ${
                      col.nonWorking
                        ? "text-[#EE005F] bg-[#EE005F]/10"
                        : "text-base-content/60"
                    }`}
                    style={{ minWidth: "50px" }}
                    role="columnheader"
                  >
                    {col.label}
                  </div>
                ))}
              </div>
            </div>

            {/* Employee Rows */}
            {employeeRows.map((employee, rowIdx) => {
              const rowHeight = 12 + employee.laneCount * (BAR_HEIGHT + BAR_GAP);

              return (
                <div
                  key={employee.userId}
                  role="row"
                  className={`flex border-b border-base-200 hover:bg-base-200/30 transition-colors ${
                    rowIdx % 2 === 0 ? "bg-base-100" : "bg-base-200/10"
                  }`}
                >
                  {/* Employee Name — sticky on horizontal scroll */}
                  <div
                    role="rowheader"
                    className={`flex-shrink-0 flex items-center px-2 border-r border-base-300 text-sm font-medium truncate sticky left-0 z-[2] ${
                      rowIdx % 2 === 0 ? "bg-base-100" : "bg-base-200/95"
                    }`}
                    style={{ width: employeeLabelWidth, minWidth: employeeLabelWidth, height: `${rowHeight}px` }}
                    title={employee.userName}
                  >
                    {employee.userName}
                  </div>

                  {/* Task Bars Area — z-[1] creates a stacking context below the sticky column (z-[2]) */}
                  <div className="flex-1 relative z-[1] overflow-hidden" style={{ height: `${rowHeight}px` }}>
                    <NonWorkingDayGrid columns={columns} />

                    {/* Task bars */}
                    {employee.taskLanes.map(({ task, lane }) => {
                      const taskStart = new Date(task.startDate);
                      const taskEnd = new Date(task.endDate);
                      taskStart.setHours(0, 0, 0, 0);
                      taskEnd.setHours(23, 59, 59, 999);

                      const pos = computeBarPosition(taskStart, taskEnd, columns);
                      if (!pos) return null;

                      const statusColor = STATUS_COLORS[task.status] || "bg-primary";

                      return (
                        <TaskBar
                          key={task.id}
                          task={task}
                          leftPercent={pos.leftPercent}
                          widthPercent={pos.widthPercent}
                          statusColor={statusColor}
                          lane={lane}
                        />
                      );
                    })}

                    <NonWorkingDayOverlay columns={columns} />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Legend */}
        <div className="flex items-center gap-4 mt-3 pt-3 border-t border-base-200">
          <span className="text-xs text-base-content/50">{t("legend")}:</span>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-info" />
            <span className="text-xs text-base-content/60">{t("statusToDo")}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-warning" />
            <span className="text-xs text-base-content/60">{t("statusInProgress")}</span>
          </div>
          <div className="flex items-center gap-1">
            <div className="w-3 h-3 rounded-full bg-success" />
            <span className="text-xs text-base-content/60">{t("statusCompleted")}</span>
          </div>
        </div>
      </div>
    </div>
  );
}
