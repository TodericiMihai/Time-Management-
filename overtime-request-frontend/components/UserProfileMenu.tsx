"use client";

import { useState, useEffect } from "react";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTranslations } from 'next-intl';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageToggle from '@/components/LanguageToggle';
import { TourHelpButton, TourWelcomeModal, UserRole } from '@/components/tour';
import { useTourPreferences } from '@/hooks/useTourPreferences';

interface UserProfileMenuProps {
  currentUser: {
    displayName: string;
    role?: string;
  } | null;
}

export function UserProfileMenu({ currentUser }: UserProfileMenuProps) {
  const { logout, user: authUser } = useAuth();
  const t = useTranslations('common');
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [showTourModal, setShowTourModal] = useState(false);
  const [isFirstTimeTour, setIsFirstTimeTour] = useState(false);
  const { shouldShowWelcome, setDontShowAgain, markWelcomeSeen } = useTourPreferences();

  // Show welcome modal for first-time users
  useEffect(() => {
    if (shouldShowWelcome && currentUser) {
      setIsFirstTimeTour(true);
      setShowTourModal(true);
      markWelcomeSeen();
    }
  }, [shouldShowWelcome, currentUser, markWelcomeSeen]);

  const handleTourHelpClick = () => {
    setIsFirstTimeTour(false);
    setShowTourModal(true);
  };

  const handleTourClose = () => {
    setShowTourModal(false);
  };

  // Map auth user role to UserRole type
  const getUserRole = (): UserRole => {
    const role = authUser?.role || currentUser?.role;
    switch (role) {
      case "PM":
        return "PM";
      case "GM":
        return "GM";
      case "Admin":
        return "ADMIN";
      default:
        return "EMPLOYEE";
    }
  };

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
    } catch {
      setIsLoggingOut(false);
    }
  };

  const getInitials = () => {
    if (!currentUser?.displayName) return "U";
    return currentUser.displayName
      .split(" ")
      .map((n: string) => n[0])
      .join("");
  };

  return (
    <div className="flex items-center gap-4">
      {/* Theme, Language and Help toggles */}
      <div className="flex items-center gap-2">
        <ThemeToggle />
        <TourHelpButton onClick={handleTourHelpClick} />
        <LanguageToggle />
      </div>

      {/* User profile dropdown */}
      <div className="relative">
        <button
          type="button"
          className="flex items-center gap-4 cursor-pointer bg-transparent border-none"
          onClick={() => setShowDropdown(!showDropdown)}
          aria-expanded={showDropdown}
          aria-haspopup="menu"
          aria-label={`User menu for ${currentUser?.displayName || 'User'}`}
        >
          <div className="text-right">
            <p className="text-sm text-gray-500 dark:text-gray-400">{t('welcomeBack')}</p>
            <p className="font-semibold text-gray-800 dark:text-white">
              {currentUser?.displayName || "User"}
            </p>
          </div>
          <div className="avatar placeholder">
            <div className="bg-primary text-primary-content rounded-full w-12">
              <span aria-hidden="true">{getInitials()}</span>
            </div>
          </div>
        </button>

        {showDropdown && (
          <>
            {/* Backdrop to close dropdown when clicking outside */}
            <div
              className="fixed inset-0 z-10"
              onClick={() => setShowDropdown(false)}
            />

            {/* Dropdown menu */}
            <div className="absolute right-0 mt-2 w-48 bg-base-100 rounded-lg shadow-lg z-20 border border-base-300" role="menu" aria-orientation="vertical">
              <div className="py-1">
                <div className="px-4 py-2 border-b border-base-300">
                  <p className="text-sm font-semibold text-gray-800 dark:text-white">
                    {currentUser?.displayName || "User"}
                  </p>
                </div>
                <button
                  onClick={handleLogout}
                  disabled={isLoggingOut}
                  className="w-full text-left px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-base-200 flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {isLoggingOut ? (
                    <>
                      <span className="loading loading-spinner loading-xs"></span>
                      <span>{t('loggingOut')}</span>
                    </>
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1"
                        />
                      </svg>
                      <span>{t('logOut')}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Tour Welcome Modal */}
      <TourWelcomeModal
        isOpen={showTourModal}
        onClose={handleTourClose}
        userName={currentUser?.displayName || "User"}
        userRole={getUserRole()}
        isFirstTime={isFirstTimeTour}
        onDontShowAgain={isFirstTimeTour ? setDontShowAgain : undefined}
      />
    </div>
  );
}
