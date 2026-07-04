"use client";

interface Tab {
  id: string;
  label: string;
}

interface RoleTabsProps {
  tabs: Tab[];
  activeTab: string;
  onChange: (tabId: string) => void;
}

/**
 * RoleTabs Component
 *
 * A reusable tab navigation component for role-based pages.
 * Provides a clean, accessible tab interface with consistent styling.
 *
 * @param tabs - Array of tab objects with id and label
 * @param activeTab - Currently active tab id
 * @param onChange - Callback function when tab is changed
 */
export default function RoleTabs({ tabs, activeTab, onChange }: RoleTabsProps) {
  return (
    <div className="border-b-2 border-gray-200 dark:border-gray-700 bg-base-100 shadow-sm">
      <nav className="-mb-px flex space-x-8 px-6" aria-label="Tabs">
        {tabs.map((tab) => {
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => onChange(tab.id)}
              className={`
                whitespace-nowrap border-b-4 py-5 px-4 text-base font-semibold
                transition-all duration-200
                ${
                  isActive
                    ? "border-primary text-primary scale-105"
                    : "border-transparent text-gray-500 dark:text-gray-400 hover:border-gray-300 dark:hover:border-gray-600 hover:text-gray-700 dark:hover:text-gray-200 hover:scale-102"
                }
              `}
              aria-current={isActive ? "page" : undefined}
            >
              {tab.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}
