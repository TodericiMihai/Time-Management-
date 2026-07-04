"use client";

import { useEffect, useCallback } from "react";
import { useRouter } from "@/i18n/routing";
import { useAuth } from "@/lib/auth/AuthContext";
import { useTranslations } from "next-intl";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredRole?: "User" | "PM" | "GM" | "Admin";
  allowedRoles?: Array<"User" | "PM" | "GM" | "Admin">;
  /** Additional permission check beyond role — grants access if returns true */
  customCheck?: (user: { role: string; canAccessStatistics: boolean }) => boolean;
}

export function ProtectedRoute({
  children,
  requiredRole,
  allowedRoles,
  customCheck,
}: ProtectedRouteProps) {
  const { user, loading } = useAuth();
  const router = useRouter();
  const t = useTranslations("common");

  const hasAccess = useCallback(
    (u: NonNullable<typeof user>): boolean => {
      // customCheck grants access independently of role checks
      if (customCheck?.(u)) return true;
      if (requiredRole && u.role !== requiredRole) return false;
      if (allowedRoles && !allowedRoles.includes(u.role)) return false;
      return true;
    },
    [customCheck, requiredRole, allowedRoles]
  );

  useEffect(() => {
    if (!loading && !user) {
      router.push("/");
      return;
    }

    if (!loading && user && !hasAccess(user)) {
      router.push("/unauthorized");
    }
  }, [user, loading, hasAccess, router]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <span className="loading loading-spinner loading-lg"></span>
          <p className="mt-4 text-gray-600">{t("loading")}</p>
        </div>
      </div>
    );
  }

  if (!user || !hasAccess(user)) {
    return null;
  }

  return <>{children}</>;
}
