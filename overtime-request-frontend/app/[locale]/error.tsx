"use client";

import { useEffect } from "react";
import { useTranslations } from "next-intl";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const t = useTranslations("errors");

  useEffect(() => {
    // Log error to error reporting service in production
    if (process.env.NODE_ENV === "production") {
      // TODO: Send to error tracking service (e.g., Sentry)
    }
  }, [error]);

  return (
    <div className="min-h-screen bg-base-200 flex items-center justify-center p-4">
      <div className="card bg-base-100 shadow-xl max-w-md w-full">
        <div className="card-body text-center">
          <div className="flex justify-center mb-4">
            <svg
              className="w-16 h-16 text-error"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
              />
            </svg>
          </div>
          <h2 className="card-title justify-center text-2xl mb-2">
            {t("boundary.title")}
          </h2>
          <p className="text-gray-600 mb-4">{t("boundary.description")}</p>
          {process.env.NODE_ENV === "development" && error.message && (
            <div className="alert alert-error text-left mb-4">
              <div className="text-sm font-mono break-all">{error.message}</div>
            </div>
          )}
          <div className="card-actions justify-center gap-2">
            <button onClick={reset} className="btn btn-primary">
              {t("boundary.tryAgain")}
            </button>
            <button
              onClick={() => (window.location.href = "/")}
              className="btn btn-ghost"
            >
              {t("boundary.goHome")}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
