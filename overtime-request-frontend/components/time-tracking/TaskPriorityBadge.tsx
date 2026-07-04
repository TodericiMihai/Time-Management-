"use client";

import { useTranslations } from 'next-intl';
import { TaskPriority } from "@/types/time-tracking";

interface TaskPriorityBadgeProps {
  priority: TaskPriority | number;
  size?: 'sm' | 'md' | 'lg';
}

const priorityConfig: Record<TaskPriority, { colorClass: string }> = {
  Low: { colorClass: 'badge-success' },
  Medium: { colorClass: 'badge-info' },
  High: { colorClass: 'badge-warning' },
  Critical: { colorClass: 'badge-primary' },
};

// Map numeric values from API to string keys
const numericToPriority: Record<number, TaskPriority> = {
  0: 'Low',
  1: 'Medium',
  2: 'High',
  3: 'Critical',
};

/**
 * TaskPriorityBadge Component
 *
 * Displays a badge indicating the priority level of a task.
 * - Low: Ghost/neutral style
 * - Medium: Warning/yellow style
 * - High: Error/red style
 * - Critical: Error outline style (more prominent)
 */
export default function TaskPriorityBadge({ priority, size = 'md' }: TaskPriorityBadgeProps) {
  const t = useTranslations('timeTracking.priority');

  // Handle numeric values from API or string values
  let effectivePriority: TaskPriority;
  if (typeof priority === 'number') {
    effectivePriority = numericToPriority[priority] || 'Low';
  } else {
    effectivePriority = priority || 'Low';
  }

  const config = priorityConfig[effectivePriority] || priorityConfig.Low;
  const sizeClass = size === 'sm' ? 'badge-sm' : size === 'lg' ? 'badge-lg' : '';

  // Get translated label
  const label = t(effectivePriority);

  return (
    <span className={`badge ${config.colorClass} ${sizeClass} whitespace-nowrap`}>
      {label}
    </span>
  );
}
