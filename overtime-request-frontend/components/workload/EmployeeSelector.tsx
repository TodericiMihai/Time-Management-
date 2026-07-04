"use client";

import { useState, useMemo, useRef } from "react";
import { Search, User as UserIcon, AlertCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { User } from "@/lib/api/users";

interface EmployeeSelectorProps {
  users: User[];
  selectedUserIds: number[];
  onAdd: (userId: number) => void;
  onRemove: (userId: number) => void;
  onClearAll?: () => void;
  isLoading?: boolean;
}

export default function EmployeeSelector({
  users,
  selectedUserIds,
  onAdd,
  onRemove,
  onClearAll,
  isLoading = false,
}: EmployeeSelectorProps) {
  const t = useTranslations("workload");
  const [searchTerm, setSearchTerm] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [highlightedIndex, setHighlightedIndex] = useState(-1);
  const inputRef = useRef<HTMLInputElement>(null);

  const selectedSet = useMemo(() => new Set(selectedUserIds), [selectedUserIds]);

  const selectedUsers = useMemo(
    () =>
      selectedUserIds
        .map((id) => users.find((u) => u.id === id))
        .filter((u): u is User => !!u),
    [users, selectedUserIds]
  );

  const filteredUsers = useMemo(() => {
    const available = users.filter((u) => !selectedSet.has(u.id));
    if (!searchTerm) return available;
    const term = searchTerm.toLowerCase();
    return available.filter(
      (u) =>
        (u.displayName?.toLowerCase() || "").includes(term) ||
        (u.email?.toLowerCase() || "").includes(term)
    );
  }, [users, searchTerm, selectedSet]);

  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSearchTerm(e.target.value);
    setIsOpen(true);
    setHighlightedIndex(-1);
  };

  const handleSelectUser = (user: User) => {
    onAdd(user.id);
    setSearchTerm("");
    setHighlightedIndex(-1);
    inputRef.current?.focus();
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (!isOpen) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        setIsOpen(true);
      }
      return;
    }

    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        setHighlightedIndex((prev) =>
          prev < filteredUsers.length - 1 ? prev + 1 : prev
        );
        break;
      case "ArrowUp":
        e.preventDefault();
        setHighlightedIndex((prev) => (prev > 0 ? prev - 1 : -1));
        break;
      case "Enter":
        e.preventDefault();
        if (highlightedIndex >= 0 && filteredUsers[highlightedIndex]) {
          handleSelectUser(filteredUsers[highlightedIndex]);
        }
        break;
      case "Escape":
        setIsOpen(false);
        setHighlightedIndex(-1);
        break;
      case "Backspace":
        if (searchTerm === "" && selectedUsers.length > 0) {
          onRemove(selectedUsers[selectedUsers.length - 1].id);
        }
        break;
    }
  };

  return (
    <div className="relative w-full max-w-md">
      <div className="flex items-center justify-between mb-1">
        <label className="block text-sm font-medium text-gray-700 dark:text-gray-300">
          {t("selectEmployees")}
        </label>
        {selectedUsers.length > 0 && onClearAll && (
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
          >
            {t("clearAll")}
          </button>
        )}
      </div>

      <div className="relative">
        <input
          ref={inputRef}
          type="text"
          value={searchTerm}
          onChange={handleSearchChange}
          onKeyDown={handleKeyDown}
          onFocus={() => setIsOpen(true)}
          onBlur={() => setTimeout(() => setIsOpen(false), 200)}
          placeholder={
            selectedUsers.length === 0
              ? t("selectEmployeePlaceholder")
              : t("addAnotherEmployee")
          }
          disabled={isLoading}
          className={`w-full px-4 py-2 pl-10 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent border-gray-300 dark:border-gray-600 dark:bg-gray-700 dark:text-white ${
            isLoading ? "bg-gray-100 dark:bg-gray-800 cursor-not-allowed" : ""
          }`}
        />
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
      </div>

      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2 mt-2">
          {selectedUsers.map((user) => (
            <span
              key={user.id}
              className="inline-flex items-center gap-1 pl-3 pr-1 py-1 bg-blue-100 dark:bg-blue-900/40 text-blue-800 dark:text-blue-200 rounded-full text-sm"
            >
              <UserIcon className="w-3.5 h-3.5" />
              <span className="font-medium">{user.displayName}</span>
              <button
                type="button"
                onClick={() => onRemove(user.id)}
                className="p-0.5 rounded-full hover:bg-blue-200 dark:hover:bg-blue-800 transition-colors"
                aria-label={t("removeEmployee")}
              >
                <X className="w-3.5 h-3.5" />
              </button>
            </span>
          ))}
        </div>
      )}

      {isOpen && (
        <div className="absolute z-50 w-full mt-1 bg-white dark:bg-gray-800 border border-gray-300 dark:border-gray-600 rounded-lg shadow-lg max-h-64 overflow-y-auto">
          {isLoading ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              {t("selectEmployeePlaceholder")}
            </div>
          ) : filteredUsers.length === 0 ? (
            <div className="p-4 text-center text-gray-500 dark:text-gray-400">
              <AlertCircle className="w-8 h-8 mx-auto mb-2 text-gray-400" />
              {users.length === 0
                ? t("errors.failedToLoadUsers")
                : selectedSet.size === users.length
                  ? t("allEmployeesSelected")
                  : t("noMatches")}
            </div>
          ) : (
            filteredUsers.map((user, index) => (
              <button
                key={user.id}
                type="button"
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => handleSelectUser(user)}
                className={`w-full text-left px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700 border-b border-gray-100 dark:border-gray-700 last:border-b-0 transition-colors ${
                  index === highlightedIndex ? "bg-blue-50 dark:bg-blue-900/30" : ""
                }`}
              >
                <div className="flex items-center gap-3">
                  <UserIcon className="w-5 h-5 text-gray-400" />
                  <div>
                    <div className="font-medium text-gray-900 dark:text-white">
                      {user.displayName}
                    </div>
                    <div className="text-sm text-gray-500 dark:text-gray-400">
                      {user.email}
                    </div>
                  </div>
                </div>
              </button>
            ))
          )}
        </div>
      )}
    </div>
  );
}
