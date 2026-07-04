"use client";

import { useRouter } from "@/i18n/routing";
import { useTranslations } from "next-intl";

export default function UnauthorizedPage() {
  const router = useRouter();
  const t = useTranslations("unauthorized");

  return (
    <div className="flex items-center justify-center min-h-screen bg-gray-50">
      <div className="text-center">
        <h1 className="text-6xl font-bold text-red-600 mb-4">{t("code")}</h1>
        <h2 className="text-3xl font-semibold text-gray-800 mb-4">{t("title")}</h2>
        <p className="text-gray-600 mb-8">
          {t("message")}
        </p>
        <button
          onClick={() => router.push("/")}
          className="btn btn-primary"
        >
          {t("goHome")}
        </button>
      </div>
    </div>
  );
}
