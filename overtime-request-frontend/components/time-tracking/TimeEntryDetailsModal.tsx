"use client";

import { TimeEntry } from "@/types/time-tracking";
import { useTranslations } from "next-intl";

interface TimeEntryDetailsModalProps {
  entry: TimeEntry | null;
  isOpen: boolean;
  onClose: () => void;
}

export default function TimeEntryDetailsModal({
  entry,
  isOpen,
  onClose,
}: TimeEntryDetailsModalProps) {
  const t = useTranslations("timeTracking");

  if (!isOpen || !entry) return null;

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString(undefined, {
      weekday: "long",
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-lg" role="dialog" aria-modal="true">
        {/* Header */}
        <h3 className="font-bold text-lg mb-4">
          {t("timeEntryDetails.title")}
        </h3>

        {/* Content */}
        <div className="space-y-4">
          {/* Date */}
          <div>
            <label className="text-sm font-medium text-base-content/70">
              {t("teamSection.date")}
            </label>
            <p className="text-base-content">{formatDate(entry.date)}</p>
          </div>

          {/* Hours */}
          <div>
            <label className="text-sm font-medium text-base-content/70">
              {t("teamSection.hoursLogged")}
            </label>
            <p className="text-base-content">{entry.hours.toFixed(2)} hours</p>
          </div>

          {/* Notes */}
          <div>
            <label className="text-sm font-medium text-base-content/70">
              {t("teamSection.notes")}
            </label>
            <div className="mt-1 p-3 bg-base-200 rounded-lg whitespace-pre-wrap break-words">
              {entry.notes || "-"}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="modal-action">
          <button onClick={onClose} className="btn">
            {t("timeEntryDetails.close")}
          </button>
        </div>
      </div>
      <div className="modal-backdrop bg-black/50" onClick={onClose}></div>
    </div>
  );
}
