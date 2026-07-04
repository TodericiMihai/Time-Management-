"use client";

import { useState, useMemo, useEffect, useRef } from "react";
import { useTranslations } from "next-intl";
import {
  Search,
  X,
  CheckSquare,
  Square,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

export interface MultiSelectItem {
  id: string;
  label: string;
  subtitle?: string;
}

interface MultiSelectModalProps {
  title: string;
  items: MultiSelectItem[];
  selectedIds: string[];
  onApply: (selectedIds: string[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

const ITEMS_PER_PAGE = 5;

export function MultiSelectModal({
  title,
  items,
  selectedIds,
  onApply,
  isOpen,
  onClose,
}: MultiSelectModalProps) {
  const t = useTranslations("gm.reports.multiSelect");
  const [search, setSearch] = useState("");
  const [localSelected, setLocalSelected] = useState<Set<string>>(
    new Set(selectedIds)
  );
  const [currentPage, setCurrentPage] = useState(1);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Sync local state when modal opens
  useEffect(() => {
    if (isOpen) {
      setLocalSelected(new Set(selectedIds));
      setSearch("");
      setCurrentPage(1);
      setTimeout(() => searchInputRef.current?.focus(), 100);
    }
  }, [isOpen, selectedIds]);

  // Filter items by search
  const filteredItems = useMemo(() => {
    if (!search.trim()) return items;
    const query = search.toLowerCase();
    return items.filter(
      (item) =>
        item.label.toLowerCase().includes(query) ||
        item.subtitle?.toLowerCase().includes(query)
    );
  }, [items, search]);

  // Reset to page 1 when search changes
  useEffect(() => {
    setCurrentPage(1);
  }, [search]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(filteredItems.length / ITEMS_PER_PAGE));
  const paginatedItems = filteredItems.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  function toggleItem(id: string) {
    setLocalSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function selectAll() {
    setLocalSelected(new Set(filteredItems.map((item) => item.id)));
  }

  function selectNone() {
    setLocalSelected(new Set());
  }

  function handleApply() {
    onApply(Array.from(localSelected));
    onClose();
  }

  if (!isOpen) return null;

  return (
    <div className="modal modal-open" onClick={onClose}>
      <div
        className="modal-box max-w-md"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-bold text-lg">{title}</h3>
          <button
            className="btn btn-sm btn-ghost btn-circle"
            onClick={onClose}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Search */}
        <div className="relative mb-3">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-base-content/50" />
          <input
            ref={searchInputRef}
            type="text"
            className="input input-bordered input-sm w-full pl-9"
            placeholder={t("searchPlaceholder")}
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        {/* Select All / None */}
        <div className="flex items-center justify-between mb-3">
          <span className="text-sm text-base-content/60">
            {t("selected", { count: localSelected.size, total: items.length })}
          </span>
          <div className="flex gap-2">
            <button
              className="btn btn-xs btn-ghost"
              onClick={selectAll}
            >
              {t("selectAll")}
            </button>
            <button
              className="btn btn-xs btn-ghost"
              onClick={selectNone}
            >
              {t("selectNone")}
            </button>
          </div>
        </div>

        {/* Items List */}
        <div className="border border-base-300 rounded-lg divide-y divide-base-300 min-h-[240px]">
          {paginatedItems.length === 0 ? (
            <div className="flex items-center justify-center h-[240px] text-base-content/50 text-sm">
              {t("noResults")}
            </div>
          ) : (
            paginatedItems.map((item) => {
              const isChecked = localSelected.has(item.id);
              return (
                <label
                  key={item.id}
                  className="flex items-center gap-3 px-3 py-2.5 hover:bg-base-200/50 cursor-pointer transition-colors"
                >
                  <span className="text-primary flex-shrink-0">
                    {isChecked ? (
                      <CheckSquare className="w-5 h-5" />
                    ) : (
                      <Square className="w-5 h-5" />
                    )}
                  </span>
                  <input
                    type="checkbox"
                    className="hidden"
                    checked={isChecked}
                    onChange={() => toggleItem(item.id)}
                  />
                  <div className="min-w-0 flex-1">
                    <div className="text-sm font-medium truncate">
                      {item.label}
                    </div>
                    {item.subtitle && (
                      <div className="text-xs text-base-content/50 truncate">
                        {item.subtitle}
                      </div>
                    )}
                  </div>
                </label>
              );
            })
          )}
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-center gap-2 mt-3">
            <button
              className="btn btn-xs btn-ghost"
              disabled={currentPage === 1}
              onClick={() => setCurrentPage((p) => p - 1)}
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-sm text-base-content/60">
              {currentPage} / {totalPages}
            </span>
            <button
              className="btn btn-xs btn-ghost"
              disabled={currentPage === totalPages}
              onClick={() => setCurrentPage((p) => p + 1)}
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Actions */}
        <div className="modal-action">
          <button className="btn btn-ghost btn-sm" onClick={onClose}>
            {t("cancel")}
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleApply}>
            {t("apply")}
          </button>
        </div>
      </div>
    </div>
  );
}
