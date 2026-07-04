"use client";

import { useState, useEffect, useMemo } from "react";
import { useTranslations } from "next-intl";
import { User, getUsers } from "@/lib/api/users";
import EmployeeSelector from "./EmployeeSelector";
import DateRangeSelector, { getCurrentWeekRange } from "./DateRangeSelector";
import WorkloadBlock from "./WorkloadBlock";

interface WorkloadSectionProps {
  currentUserId: number;
}

interface DateRange {
  start: string;
  end: string;
}

export default function WorkloadSection({ currentUserId }: WorkloadSectionProps) {
  const t = useTranslations("workload");

  const [users, setUsers] = useState<User[]>([]);
  const [selectedUserIds, setSelectedUserIds] = useState<number[]>([]);
  const [dateRange, setDateRange] = useState<DateRange>(getCurrentWeekRange());
  const [isLoadingUsers, setIsLoadingUsers] = useState(true);
  const [usersError, setUsersError] = useState<string | null>(null);

  useEffect(() => {
    async function fetchUsers() {
      try {
        setIsLoadingUsers(true);
        const fetchedUsers = await getUsers();
        setUsers(fetchedUsers);
      } catch (err) {
        console.error("Failed to fetch users:", err);
        setUsersError(t("errors.failedToLoadUsers"));
      } finally {
        setIsLoadingUsers(false);
      }
    }
    fetchUsers();
  }, [t]);

  const selectedUsers = useMemo(
    () =>
      selectedUserIds
        .map((id) => users.find((u) => u.id === id))
        .filter((u): u is User => !!u),
    [users, selectedUserIds]
  );

  const handleAdd = (userId: number) => {
    setSelectedUserIds((prev) =>
      prev.includes(userId) ? prev : [...prev, userId]
    );
  };

  const handleRemove = (userId: number) => {
    setSelectedUserIds((prev) => prev.filter((id) => id !== userId));
  };

  const handleClearAll = () => {
    setSelectedUserIds([]);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <div className="p-3 bg-primary/10 rounded-lg">
          <svg
            className="w-6 h-6 text-primary"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
            />
          </svg>
        </div>
        <div>
          <h2 className="text-2xl font-bold text-gray-800">{t("title")}</h2>
          <p className="text-sm text-gray-500">{t("description")}</p>
        </div>
      </div>

      <div className="bg-base-100 rounded-lg shadow-md p-6">
        <div className="flex flex-col lg:flex-row lg:items-start gap-6">
          <EmployeeSelector
            users={users}
            selectedUserIds={selectedUserIds}
            onAdd={handleAdd}
            onRemove={handleRemove}
            onClearAll={handleClearAll}
            isLoading={isLoadingUsers}
          />

          <div className="flex-1">
            <DateRangeSelector value={dateRange} onChange={setDateRange} />
          </div>
        </div>
      </div>

      {usersError && (
        <div className="alert alert-error">
          <span>{usersError}</span>
        </div>
      )}

      {selectedUsers.length === 0 && !isLoadingUsers && (
        <div className="bg-base-100 rounded-lg shadow-md p-12 text-center">
          <svg
            className="w-16 h-16 mx-auto text-gray-400 mb-4"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
            />
          </svg>
          <h3 className="text-lg font-medium text-gray-700 mb-2">
            {t("emptyState.noEmployees")}
          </h3>
        </div>
      )}

      {selectedUsers.length > 0 && (
        <div className="space-y-4">
          {selectedUsers.map((user, index) => (
            <WorkloadBlock
              key={user.id}
              user={user}
              dateRange={dateRange}
              currentUserId={currentUserId}
              defaultExpanded={index === 0}
              onRemove={() => handleRemove(user.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}
