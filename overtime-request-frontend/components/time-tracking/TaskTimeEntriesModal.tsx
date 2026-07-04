"use client";

import { useState, useEffect } from "react";
import { useTranslations } from 'next-intl';
import { getTaskTimeEntries, updateTimeEntry } from "@/lib/api/time-tracking";
import { TimeEntry, PagedResult, TaskStatus } from "@/types/time-tracking";
import { usePreventScrollOnNumberInput } from "@/hooks/usePreventScrollOnNumberInput";

interface TaskTimeEntriesModalProps {
  taskId: number | null;
  taskName: string;
  taskDescription?: string;
  taskStatus?: TaskStatus;
  isOpen: boolean;
  onClose: () => void;
  userRole?: 'User' | 'PM' | 'GM' | 'Admin';
  onTimeEntryUpdated?: () => void;
}

export default function TaskTimeEntriesModal({
  taskId,
  taskName,
  taskDescription,
  taskStatus,
  isOpen,
  onClose,
  userRole,
  onTimeEntryUpdated,
}: TaskTimeEntriesModalProps) {
  const t = useTranslations('timeTracking.taskTimeEntriesModal');
  const preventScroll = usePreventScrollOnNumberInput();
  // State management
  const [timeEntries, setTimeEntries] = useState<PagedResult<TimeEntry> | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize] = useState(10);

  // Edit state
  const [editingEntryId, setEditingEntryId] = useState<number | null>(null);
  const [editHours, setEditHours] = useState<string>("");
  const [editNotes, setEditNotes] = useState<string | undefined>(undefined);
  const [isSaving, setIsSaving] = useState(false);

  // Check if user can edit time entries (PM, GM, or Admin) and task is not completed
  // Handle both string ('Completed') and numeric (2) status values from the API
  // The API may return status as a number (enum value) rather than string
  const statusValue = taskStatus as unknown;
  const isTaskCompleted = statusValue === 'Completed' || statusValue === 2 || statusValue === '2';
  const canEdit = (userRole === 'PM' || userRole === 'GM' || userRole === 'Admin') && !isTaskCompleted;

  // Load time entries when modal opens or page changes
  useEffect(() => {
    if (isOpen && taskId) {
      loadTimeEntries();
    }
  }, [isOpen, taskId, currentPage]);

  // Reset edit state when modal closes
  useEffect(() => {
    if (!isOpen) {
      setEditingEntryId(null);
      setEditHours("");
      setEditNotes(undefined);
    }
  }, [isOpen]);

  const loadTimeEntries = async () => {
    if (!taskId) return;

    try {
      setIsLoading(true);
      const entriesData = await getTaskTimeEntries(taskId, {
        pageNumber: currentPage,
        pageSize,
      });
      setTimeEntries(entriesData);
    } catch (err) {
      alert(t('errors.failedToLoad'));
    } finally {
      setIsLoading(false);
    }
  };

  const handlePreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
    }
  };

  const handleNextPage = () => {
    if (timeEntries && currentPage < timeEntries.pagination.totalPages) {
      setCurrentPage(currentPage + 1);
    }
  };

  const handleStartEdit = (entry: TimeEntry) => {
    setEditingEntryId(entry.id);
    setEditHours(entry.hours.toString());
    setEditNotes(entry.notes);
  };

  const handleCancelEdit = () => {
    setEditingEntryId(null);
    setEditHours("");
    setEditNotes(undefined);
  };

  const handleSaveEdit = async (entryId: number) => {
    const hoursValue = parseFloat(editHours);
    if (isNaN(hoursValue) || hoursValue <= 0 || hoursValue > 24) {
      alert(t('validation.invalidHours'));
      return;
    }

    try {
      setIsSaving(true);
      await updateTimeEntry(entryId, { hours: hoursValue, notes: editNotes });
      setEditingEntryId(null);
      await loadTimeEntries();
      onTimeEntryUpdated?.();
    } catch (err) {
      alert(t('errors.failedToUpdate'));
    } finally {
      setIsSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="modal modal-open">
      <div className="modal-box max-w-4xl" role="dialog" aria-modal="true" aria-labelledby="task-time-entries-modal-title">
        {/* Header */}
        <h3 className="font-bold text-2xl mb-4" id="task-time-entries-modal-title">{t('title', { taskName })}</h3>

        {/* Completed Task Warning */}
        {isTaskCompleted && (userRole === 'PM' || userRole === 'GM' || userRole === 'Admin') && (
          <div className="alert alert-warning mb-4">
            <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
            </svg>
            <span>{t('completedTaskWarning')}</span>
          </div>
        )}

        {/* Loading State */}
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <span className="loading loading-spinner loading-lg text-primary"></span>
          </div>
        )}

        {/* Task Description */}
        {!isLoading && taskDescription && (
          <div className="mb-6">
            <h4 className="font-semibold text-lg mb-2">{t('description')}</h4>
            <div className="bg-base-200 p-4 rounded-lg">
              <p className="text-gray-700 dark:text-gray-300 whitespace-pre-wrap">{taskDescription}</p>
            </div>
          </div>
        )}

        {/* Empty State */}
        {!isLoading && timeEntries && timeEntries.data.length === 0 && (
          <div className="text-center py-12">
            <p className="text-gray-500 mb-4">{t('noEntries')}</p>
          </div>
        )}

        {/* Time Entries Table */}
        {!isLoading && timeEntries && timeEntries.data.length > 0 && (
          <>
            <div className="overflow-x-auto">
              <table className="table w-full">
                <thead>
                  <tr>
                    <th>{t('date')}</th>
                    <th>{t('hours')}</th>
                    <th>{t('notes')}</th>
                    <th>{t('loggedAt')}</th>
                    {canEdit && <th>{t('actions')}</th>}
                  </tr>
                </thead>
                <tbody>
                  {timeEntries.data.map((entry) => (
                    <tr key={entry.id}>
                      <td>{new Date(entry.date).toLocaleDateString()}</td>
                      <td className="font-semibold">
                        {editingEntryId === entry.id ? (
                          <input
                            type="number"
                            step="0.25"
                            min="0.25"
                            max="24"
                            value={editHours}
                            onChange={(e) => setEditHours(e.target.value)}
                            className="input input-sm input-bordered w-20"
                            autoFocus
                            onWheel={preventScroll}
                          />
                        ) : (
                          <>{entry.hours.toFixed(2)} hrs</>
                        )}
                      </td>
                      <td className="max-w-xs">
                        {entry.notes ? (
                          <span className="text-sm">{entry.notes}</span>
                        ) : (
                          <span className="text-gray-400 text-sm italic">{t('noNotes')}</span>
                        )}
                      </td>
                      <td className="text-sm text-gray-500">
                        {new Date(entry.createdAt).toLocaleString()}
                      </td>
                      {canEdit && (
                        <td>
                          {editingEntryId === entry.id ? (
                            <div className="flex items-center gap-2">
                              <button
                                onClick={() => handleSaveEdit(entry.id)}
                                disabled={isSaving}
                                className="btn btn-sm btn-success"
                              >
                                {isSaving ? (
                                  <span className="loading loading-spinner loading-xs"></span>
                                ) : (
                                  t('save')
                                )}
                              </button>
                              <button
                                onClick={handleCancelEdit}
                                disabled={isSaving}
                                className="btn btn-sm btn-ghost"
                              >
                                {t('cancel')}
                              </button>
                            </div>
                          ) : (
                            <button
                              onClick={() => handleStartEdit(entry)}
                              className="btn btn-sm btn-ghost"
                              title={t('editHours')}
                            >
                              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                              </svg>
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            <div className="flex justify-between items-center mt-6">
              <div className="text-sm text-gray-600">
                {t('pagination', {
                  current: timeEntries.pagination.currentPage,
                  total: timeEntries.pagination.totalPages,
                  count: timeEntries.pagination.totalCount
                })}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={handlePreviousPage}
                  disabled={currentPage === 1}
                  className="btn btn-sm btn-outline"
                >
                  {t('previous')}
                </button>
                <button
                  onClick={handleNextPage}
                  disabled={currentPage >= timeEntries.pagination.totalPages}
                  className="btn btn-sm btn-outline"
                >
                  {t('next')}
                </button>
              </div>
            </div>
          </>
        )}

        {/* Actions */}
        <div className="modal-action">
          <button onClick={onClose} className="btn">
            {t('close')}
          </button>
        </div>
      </div>
      <div className="modal-backdrop" onClick={onClose}></div>
    </div>
  );
}
