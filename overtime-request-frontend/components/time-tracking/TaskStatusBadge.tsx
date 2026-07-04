"use client";

import { useTranslations } from 'next-intl';
import { TaskStatus } from "@/types/time-tracking";

interface TaskStatusBadgeProps {
  status: TaskStatus | number;
  size?: 'sm' | 'md' | 'lg';
}

const statusConfig: Record<TaskStatus, { colorClass: string }> = {
  ToDo: { colorClass: 'badge-ghost' },
  InProgress: { colorClass: 'badge-info' },
  Completed: { colorClass: 'badge-success' },
};

// Map numeric values from API to string keys
const numericToStatus: Record<number, TaskStatus> = {
  0: 'ToDo',
  1: 'InProgress',
  2: 'Completed',
};

/**
 * TaskStatusBadge Component
 *
 * Displays a badge indicating the current status of a task.
 * - ToDo: Ghost/neutral style
 * - InProgress: Info/blue style
 * - Completed: Success/green style
 */
export default function TaskStatusBadge({ status, size = 'md' }: TaskStatusBadgeProps) {
  const t = useTranslations('timeTracking.status');

  // Handle numeric values from API or string values
  let effectiveStatus: TaskStatus;
  if (typeof status === 'number') {
    effectiveStatus = numericToStatus[status] || 'ToDo';
  } else {
    effectiveStatus = status || 'ToDo';
  }

  const config = statusConfig[effectiveStatus] || statusConfig.ToDo;
  const sizeClass = size === 'sm' ? 'badge-sm' : size === 'lg' ? 'badge-lg' : '';

  // Get translated label
  const label = t(effectiveStatus);

  return (
    <span className={`badge ${config.colorClass} ${sizeClass} whitespace-nowrap`}>
      {label}
    </span>
  );
}
