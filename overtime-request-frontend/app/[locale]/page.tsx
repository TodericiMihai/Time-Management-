"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";
import Image from "next/image";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTranslations, useLocale } from 'next-intl';
import ThemeToggle from '@/components/ThemeToggle';
import LanguageToggle from '@/components/LanguageToggle';

export default function LoginPage() {
  const router = useRouter();
  const { user, loading, login } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const isDevMode = process.env.NEXT_PUBLIC_DEV_MODE === "true";
  const t = useTranslations('auth');
  const tCommon = useTranslations('common');
  const locale = useLocale();

  // Redirect if already authenticated
  useEffect(() => {
    if (!loading && user) {
      // Redirect based on role, maintaining locale
      const basePath = locale === 'ro' ? '' : `/${locale}`;
      switch (user.role) {
        case "Admin":
          router.push(`${basePath}/admin`);
          break;
        case "GM":
          router.push(`${basePath}/gm`);
          break;
        case "PM":
          router.push(`${basePath}/pm`);
          break;
        case "User":
        default:
          router.push(`${basePath}/employee`);
          break;
      }
    }
  }, [user, loading, router, locale]);

  const handleMicrosoftLogin = async () => {
    setIsLoading(true);
    try {
      await login();
    } catch {
      setIsLoading(false);
    }
  };

  const handleDevLogin = (role: string, path: string) => {
    // In dev mode, simulate login by storing role in localStorage
    // Map roles to their corresponding user IDs and names from the database
    const userMap: Record<string, { id: number; name: string; email: string }> = {
      "User": { id: 1, name: "John Doe", email: "john.doe@company.com" },
      "PM": { id: 2, name: "Jane Smith", email: "jane.smith@company.com" },
      "GM": { id: 3, name: "Bob Manager", email: "bob.manager@company.com" },
      "Admin": { id: 4, name: "Alice Admin", email: "alice.admin@company.com" },
    };

    const userData = userMap[role] || userMap["User"];

    try {
      localStorage.setItem("devRole", role);
      localStorage.setItem("devUser", JSON.stringify({
        id: userData.id,
        displayName: userData.name,
        upn: userData.email,
        entraObjectId: `dev-${userData.id}`,
        role: role,
        isActive: true,
      }));

      // Ensure localStorage is committed before navigation (Safari fix)
      const stored = localStorage.getItem("devUser");
      if (stored) {
        // Navigate with locale prefix
        const basePath = locale === 'ro' ? '' : `/${locale}`;
        router.push(`${basePath}${path}`);
      }
    } catch {
      // Dev mode storage failed - user may need to try again
    }
  };

  // Show loading while checking auth status
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-rose-100 dark:from-gray-900 dark:to-gray-800">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-gray-600 dark:text-gray-300">{tCommon('loading')}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-rose-100 dark:from-gray-900 dark:to-gray-800 relative">
      {/* Theme and Language toggles */}
      <div className="absolute top-4 right-4 flex items-center gap-2">
        <ThemeToggle />
        <LanguageToggle />
      </div>

      <div className="card w-96 bg-base-100 shadow-2xl">
        <div className="card-body">
          {/* Logo and Title */}
          <div className="text-center mb-6">
            <div className="flex justify-center mb-4">
              <div className="relative w-24 h-24">
                <Image
                  src="/logo.png"
                  alt="Company Logo"
                  fill
                  className="object-contain"
                  priority
                />
              </div>
            </div>
            <h1 className="text-3xl font-bold text-gray-800 dark:text-white">
              {t('appTitle')}
            </h1>
            <p className="text-gray-500 dark:text-gray-400 mt-2">{t('appSubtitle')}</p>
          </div>

          {/* Microsoft Login Button */}
          <button
            onClick={handleMicrosoftLogin}
            disabled={isLoading}
            className="btn btn-primary w-full gap-2"
          >
            {isLoading ? (
              <span className="loading loading-spinner"></span>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  viewBox="0 0 23 23"
                  fill="none"
                >
                  <path fill="#f3f3f3" d="M0 0h23v23H0z" />
                  <path fill="#f35325" d="M1 1h10v10H1z" />
                  <path fill="#81bc06" d="M12 1h10v10H12z" />
                  <path fill="#05a6f0" d="M1 12h10v10H1z" />
                  <path fill="#ffba08" d="M12 12h10v10H12z" />
                </svg>
                {t('signInWithMicrosoft')}
              </>
            )}
          </button>

          {/* Dev Mode Section */}
          {isDevMode && (
            <>
              <div className="divider">{t('devMode')}</div>
              <div className="text-sm text-center text-gray-500 mb-3">
                {t('devModeDescription')}
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  onClick={() => handleDevLogin("User", "/employee")}
                  className="btn btn-outline btn-sm"
                >
                  <svg
                    className="w-4 h-4"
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
                  {t('roles.employee')}
                </button>

                <button
                  onClick={() => handleDevLogin("PM", "/pm")}
                  className="btn btn-outline btn-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M21 13.255A23.931 23.931 0 0112 15c-3.183 0-6.22-.62-9-1.745M16 6V4a2 2 0 00-2-2h-4a2 2 0 00-2 2v2m4 6h.01M5 20h14a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"
                    />
                  </svg>
                  {t('roles.pm')}
                </button>

                <button
                  onClick={() => handleDevLogin("GM", "/gm")}
                  className="btn btn-outline btn-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
                    />
                  </svg>
                  {t('roles.gm')}
                </button>

                <button
                  onClick={() => handleDevLogin("Admin", "/admin")}
                  className="btn btn-outline btn-sm"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"
                    />
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                    />
                  </svg>
                  {t('roles.admin')}
                </button>
              </div>

              <div className="text-xs text-center text-warning mt-2">
                {t('devModeWarning')}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
