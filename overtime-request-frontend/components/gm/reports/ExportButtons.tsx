"use client";

import { useTranslations } from "next-intl";
import { FileSpreadsheet, FileText } from "lucide-react";

interface ExportButtonsProps {
  onExport: (format: "excel" | "pdf") => void;
  isExporting: boolean;
  disabled?: boolean;
}

export function ExportButtons({ onExport, isExporting, disabled }: ExportButtonsProps) {
  const t = useTranslations("gm.reports.hoursWorked");

  return (
    <div className="flex gap-2">
      <button
        className="btn btn-outline btn-sm gap-2"
        onClick={() => onExport("excel")}
        disabled={isExporting || disabled}
        aria-label={t("exportExcel")}
      >
        {isExporting ? (
          <span className="loading loading-spinner loading-sm"></span>
        ) : (
          <FileSpreadsheet className="w-4 h-4" aria-hidden="true" />
        )}
        {t("exportExcel")}
      </button>
      <button
        className="btn btn-outline btn-sm gap-2"
        onClick={() => onExport("pdf")}
        disabled={isExporting || disabled}
        aria-label={t("exportPdf")}
      >
        {isExporting ? (
          <span className="loading loading-spinner loading-sm"></span>
        ) : (
          <FileText className="w-4 h-4" aria-hidden="true" />
        )}
        {t("exportPdf")}
      </button>
    </div>
  );
}
