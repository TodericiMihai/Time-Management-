'use client';

import { useTheme } from '@/lib/theme/ThemeContext';

const ThemeToggle: React.FC = () => {
  const { isDarkMode, toggleTheme, mounted } = useTheme();

  // Don't render anything until mounted to prevent hydration mismatch
  if (!mounted) {
    return (
      <div className="w-7 h-7" /> // Placeholder to prevent layout shift
    );
  }

  return (
    <label className="swap swap-rotate">
      <input
        type="checkbox"
        checked={isDarkMode}
        onChange={toggleTheme}
        aria-label="Toggle dark mode"
      />

      {/* Sun icon - Light mode */}
      <svg
        className="swap-off w-7 h-7 text-gray-800 dark:text-gray-200"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z"
        />
      </svg>

      {/* Moon icon - Dark mode */}
      <svg
        className="swap-on w-7 h-7 text-yellow-400"
        fill="none"
        viewBox="0 0 24 24"
        stroke="currentColor"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z"
        />
      </svg>
    </label>
  );
};

export default ThemeToggle;
