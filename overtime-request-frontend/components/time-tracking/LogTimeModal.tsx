"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { CreateTimeEntryInput } from "@/types/time-tracking";
import { CharacterLimits, exceedsLimit } from "@/lib/validation/character-limits";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

interface LogTimeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit: (data: CreateTimeEntryInput) => Promise<void>;
  taskId: number;
  taskName: string;
  taskStartDate: string;
  taskEndDate: string;
}

/**
 * LogTimeModal Component
 *
 * Modal form for logging time entries on a task.
 * Validates date and hours input with proper constraints.
 */
export default function LogTimeModal({
  isOpen,
  onClose,
  onSubmit,
  taskId,
  taskName,
  taskStartDate,
  taskEndDate,
}: LogTimeModalProps) {
  const t = useTranslations('timeTracking.logTimeModal');
  const preventScroll = usePreventScrollOnNumberInput();

  const [formData, setFormData] = useState<CreateTimeEntryInput>({
    taskId,
    date: new Date().toISOString().split("T")[0],
    hours: 0,
    notes: "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});

  // Update taskId when it changes
  useEffect(() => {
    setFormData((prev) => ({ ...prev, taskId }));
  }, [taskId]);

  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {};
    const today = new Date().toISOString().split("T")[0];

    // Parse task dates consistently
    const parseTaskDate = (dateStr: string): string => {
      try {
        const date = new Date(dateStr);
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, '0');
        const day = String(date.getDate()).padStart(2, '0');
        return `${year}-${month}-${day}`;
      } catch {
        return dateStr.split("T")[0];
      }
    };

    const taskStart = parseTaskDate(taskStartDate);
    const taskEnd = parseTaskDate(taskEndDate);

    if (!formData.date) {
      newErrors.date = t('validation.dateRequired');
    } else if (formData.date > today) {
      newErrors.date = t('validation.futureDateNotAllowed');
    } else if (formData.date < taskStart) {
      newErrors.date = t('validation.beforeStartDate', { date: taskStart });
    } else if (formData.date > taskEnd) {
      newErrors.date = t('validation.afterEndDate', { date: taskEnd });
    }

    if (formData.hours <= 0) {
      newErrors.hours = t('validation.hoursRequired');
    } else if (formData.hours > 24) {
      newErrors.hours = t('validation.hoursExceeded');
    }

    if (exceedsLimit(formData.notes, 'Notes')) {
      newErrors.notes = t('validation.notesTooLong');
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    setErrors({});

    try {
      await onSubmit(formData);
      resetForm();
      onClose();
    } catch (err: any) {
      setErrors({
        submit: err.response?.data?.message || err.message || t('errors.failedToLog'),
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setFormData({
      taskId,
      date: new Date().toISOString().split("T")[0],
      hours: 0,
      notes: "",
    });
    setErrors({});
  };

  const handleChange = (field: keyof CreateTimeEntryInput, value: string | number) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors((prev) => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  const handleClose = () => {
    if (!isSubmitting) {
      resetForm();
      onClose();
    }
  };

  if (!isOpen) return null;

  // Get today's date in YYYY-MM-DD format
  const today = new Date().toISOString().split("T")[0];

  // Parse task dates - handle both ISO datetime strings and date-only strings
  const parseTaskDate = (dateStr: string): string => {
    try {
      // Create a date object and format it as YYYY-MM-DD in local timezone
      const date = new Date(dateStr);
      const year = date.getFullYear();
      const month = String(date.getMonth() + 1).padStart(2, '0');
      const day = String(date.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    } catch {
      // Fallback: just extract date portion if it's already a simple date string
      return dateStr.split("T")[0];
    }
  };

  const taskStart = parseTaskDate(taskStartDate);
  const taskEnd = parseTaskDate(taskEndDate);

  // The max date should be the earliest of: today or task end date
  const maxDate = today < taskEnd ? today : taskEnd;
  // The min date should be the task start date
  const minDate = taskStart;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-md" role="dialog" aria-modal="true" aria-labelledby="log-time-modal-title">
        <h3 className="font-bold text-2xl mb-2" id="log-time-modal-title">{t('title')}</h3>
        <p className="text-sm text-gray-600 mb-6">
          {t('taskLabel')} <span className="font-medium">{taskName}</span>
        </p>

        {errors.submit && (
          <div className="alert alert-error mb-4" role="alert">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span>{errors.submit}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('date')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="date"
              className={`input input-bordered ${errors.date ? "input-error" : ""}`}
              value={formData.date}
              onChange={(e) => handleChange("date", e.target.value)}
              min={minDate}
              max={maxDate}
              disabled={isSubmitting}
              required
            />
            {errors.date && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.date}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t('validDates', { start: taskStart, end: taskEnd })}
              </span>
            </label>
          </div>

          {/* Hours */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">
                {t('hours')} <span className="text-error">*</span>
              </span>
            </label>
            <input
              type="number"
              step="0.25"
              min="0.25"
              max="24"
              placeholder={t('hoursPlaceholder')}
              className={`input input-bordered ${errors.hours ? "input-error" : ""}`}
              value={formData.hours || ""}
              onChange={(e) => handleChange("hours", parseFloat(e.target.value) || 0)}
              disabled={isSubmitting}
              required
              onWheel={preventScroll}
            />
            {errors.hours && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.hours}</span>
              </label>
            )}
            <label className="label">
              <span className="label-text-alt text-gray-500">
                {t('hoursHint')}
              </span>
            </label>
          </div>

          {/* Notes */}
          <div className="form-control">
            <label className="label">
              <span className="label-text font-semibold">{t('notes')}</span>
            </label>
            <textarea
              placeholder={t('notesPlaceholder')}
              className={`textarea textarea-bordered h-24 ${errors.notes ? "textarea-error" : ""}`}
              value={formData.notes}
              onChange={(e) => handleChange("notes", e.target.value)}
              maxLength={CharacterLimits.Notes}
              disabled={isSubmitting}
            />
            {errors.notes && (
              <label className="label">
                <span className="label-text-alt text-error">{errors.notes}</span>
              </label>
            )}
          </div>

          {/* Info Alert */}
          <div className="alert alert-info" role="alert">
            <svg
              className="w-6 h-6"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            <span className="text-sm">
              {t('infoMessage')}
            </span>
          </div>
        </form>

        {/* Actions */}
        <div className="modal-action">
          <button
            type="button"
            onClick={handleClose}
            className="btn btn-ghost"
            disabled={isSubmitting}
          >
            {t('cancel')}
          </button>
          <button
            type="button"
            onClick={handleSubmit}
            className="btn btn-primary"
            disabled={isSubmitting}
          >
            {isSubmitting ? (
              <>
                <span className="loading loading-spinner loading-sm"></span>
                {t('logging')}
              </>
            ) : (
              t('submit')
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={handleClose}></div>
    </div>
  );
}
