"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { HoursWorkedReport } from "./HoursWorkedReport";
import { OvertimeReport } from "./OvertimeReport";
import { ProjectsReport } from "./ProjectsReport";

type ReportType = "hours-worked" | "overtime" | "projects";

export function ReportsSection() {
  const t = useTranslations("gm.reports");
  const [activeReport, setActiveReport] = useState<ReportType>("hours-worked");

  return (
    <div className="space-y-6">
      {/* Report Type Selector */}
      <div className="flex gap-2">
        <button
          onClick={() => setActiveReport("hours-worked")}
          className={`btn ${
            activeReport === "hours-worked" ? "btn-primary" : "btn-ghost"
          }`}
        >
          {t("hoursWorked.title")}
        </button>
        <button
          onClick={() => setActiveReport("overtime")}
          className={`btn ${
            activeReport === "overtime" ? "btn-primary" : "btn-ghost"
          }`}
        >
          {t("overtime.title")}
        </button>
        <button
          onClick={() => setActiveReport("projects")}
          className={`btn ${
            activeReport === "projects" ? "btn-primary" : "btn-ghost"
          }`}
        >
          {t("projects.title")}
        </button>
      </div>

      {/* Active Report */}
      {activeReport === "hours-worked" && <HoursWorkedReport />}
      {activeReport === "overtime" && <OvertimeReport />}
      {activeReport === "projects" && <ProjectsReport />}
    </div>
  );
}
