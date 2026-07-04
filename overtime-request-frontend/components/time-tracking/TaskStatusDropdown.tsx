"use client";

import { useState, useRef, useEffect } from "react";
import { createPortal } from "react-dom";
import { useTranslations } from 'next-intl';
import { TaskStatus } from "@/types/time-tracking";
import { updateTask } from "@/lib/api/time-tracking";

interface TaskStatusChangeButtonProps {
  taskId: number;
  currentStatus: TaskStatus | number;
  isArchived: boolean;
  isOwner: boolean;
  userId: number;
  onStatusChange: () => void;
}

const statusConfig: Record<TaskStatus, { colorClass: string; dotClass: string }> = {
  ToDo: { colorClass: 'badge-ghost', dotClass: 'bg-gray-400' },
  InProgress: { colorClass: 'badge-info', dotClass: 'bg-info' },
  Completed: { colorClass: 'badge-success', dotClass: 'bg-success' },
};

const numericToStatus: Record<number, TaskStatus> = {
  0: 'ToDo',
  1: 'InProgress',
  2: 'Completed',
};

function getAllowedTransitions(status: TaskStatus): TaskStatus[] {
  switch (status) {
    case 'ToDo':
      return ['InProgress', 'Completed'];
    case 'InProgress':
      return ['Completed'];
    case 'Completed':
      return [];
    default:
      return [];
  }
}

/**
 * TaskStatusChangeButton Component
 *
 * A button that opens a popover to change task status.
 * Uses portal to render popover outside table overflow.
 */
export default function TaskStatusChangeButton({
  taskId,
  currentStatus,
  isArchived,
  isOwner,
  userId,
  onStatusChange,
}: TaskStatusChangeButtonProps) {
  const t = useTranslations('timeTracking.status');
  const [isOpen, setIsOpen] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [popoverPosition, setPopoverPosition] = useState({ top: 0, left: 0 });
  const buttonRef = useRef<HTMLButtonElement>(null);
  const popoverRef = useRef<HTMLDivElement>(null);

  const effectiveStatus: TaskStatus = typeof currentStatus === 'number'
    ? (numericToStatus[currentStatus] || 'ToDo')
    : (currentStatus || 'ToDo');

  const allowedTransitions = getAllowedTransitions(effectiveStatus);
  const canChangeStatus = isOwner && !isArchived && allowedTransitions.length > 0;

  // Calculate popover position when opening
  useEffect(() => {
    if (isOpen && buttonRef.current) {
      const rect = buttonRef.current.getBoundingClientRect();
      setPopoverPosition({
        top: rect.top - 8, // Position above the button
        left: rect.left + rect.width / 2, // Center horizontally
      });
    }
  }, [isOpen]);

  // Close popover when clicking outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (
        popoverRef.current &&
        !popoverRef.current.contains(event.target as Node) &&
        buttonRef.current &&
        !buttonRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [isOpen]);

  // Close on scroll
  useEffect(() => {
    if (isOpen) {
      const handleScroll = () => setIsOpen(false);
      window.addEventListener('scroll', handleScroll, true);
      return () => window.removeEventListener('scroll', handleScroll, true);
    }
  }, [isOpen]);

  const handleStatusChange = async (newStatus: TaskStatus) => {
    if (!canChangeStatus || isUpdating) return;

    try {
      setIsUpdating(true);
      await updateTask(taskId, { status: newStatus }, userId);
      setIsOpen(false);
      onStatusChange();
    } catch (error) {
      console.error('Failed to update status:', error);
      alert(t('updateError'));
    } finally {
      setIsUpdating(false);
    }
  };

  // Don't render if user can't change status
  if (!canChangeStatus) {
    return null;
  }

  const currentConfig = statusConfig[effectiveStatus];

  const popoverContent = (
    <div
      ref={popoverRef}
      className="fixed z-[9999]"
      style={{
        top: popoverPosition.top,
        left: popoverPosition.left,
        transform: 'translate(-50%, -100%)',
      }}
    >
      <div className="bg-base-100 border border-base-300 rounded-lg shadow-xl p-3 min-w-[180px]">
        {/* Header with current status */}
        <div className="text-xs font-medium text-base-content/60 mb-2">{t('currentStatus')}</div>
        <div className="flex items-center gap-2 mb-3 pb-3 border-b border-base-300">
          <span className={`w-2 h-2 rounded-full ${currentConfig.dotClass}`}></span>
          <span className="font-medium">{t(effectiveStatus)}</span>
        </div>

        {/* Available transitions */}
        <div className="text-xs font-medium text-base-content/60 mb-2">{t('changeTo')}</div>
        <div className="space-y-1">
          {allowedTransitions.map((status) => {
            const statusStyle = statusConfig[status];
            return (
              <button
                key={status}
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStatusChange(status);
                }}
                disabled={isUpdating}
                className="w-full px-3 py-2 text-left text-sm rounded-md hover:bg-base-200 flex items-center gap-2 transition-colors"
              >
                <span className={`w-2 h-2 rounded-full ${statusStyle.dotClass}`}></span>
                {t(status)}
              </button>
            );
          })}
        </div>
      </div>
      {/* Arrow pointing down */}
      <div className="absolute left-1/2 -bottom-1 w-2 h-2 bg-base-100 border-r border-b border-base-300 transform -translate-x-1/2 rotate-45"></div>
    </div>
  );

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsOpen(!isOpen);
        }}
        className="btn btn-ghost btn-xs px-1"
        title={t('changeStatus')}
        disabled={isUpdating}
      >
        {isUpdating ? (
          <span className="loading loading-spinner loading-xs"></span>
        ) : (
          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4" />
          </svg>
        )}
      </button>

      {isOpen && typeof document !== 'undefined' && createPortal(popoverContent, document.body)}
    </>
  );
}
