"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

export type UserRole = "EMPLOYEE" | "PM" | "GM" | "ADMIN";

interface TourWelcomeModalProps {
  isOpen: boolean;
  onClose: () => void;
  userName: string;
  userRole: UserRole;
  isFirstTime?: boolean;
  onDontShowAgain?: (value: boolean) => void;
}

const getManualUrlByRole = (role: UserRole): string => {
  const baseUrl = "/manuals/";

  switch (role) {
    case "EMPLOYEE":
      return `${baseUrl}EMPLOYEE_MANUAL.html`;
    case "PM":
      return `${baseUrl}PM_MANUAL.html`;
    case "GM":
    case "ADMIN":
      return `${baseUrl}GM_MANUAL.html`;
    default:
      return `${baseUrl}EMPLOYEE_MANUAL.html`;
  }
};

export default function TourWelcomeModal({
  isOpen,
  onClose,
  userName,
  userRole,
  isFirstTime = false,
  onDontShowAgain,
}: TourWelcomeModalProps) {
  const t = useTranslations("tour");
  const tCommon = useTranslations("common");
  const [dontShowAgain, setDontShowAgain] = useState(false);

  if (!isOpen) return null;

  const handleStartTour = () => {
    const url = getManualUrlByRole(userRole);
    window.open(url, "_blank");

    if (dontShowAgain && onDontShowAgain) {
      onDontShowAgain(true);
    }
    onClose();
  };

  const handleSkip = () => {
    if (dontShowAgain && onDontShowAgain) {
      onDontShowAgain(true);
    }
    onClose();
  };

  const handleDontShowAgainChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDontShowAgain(e.target.checked);
  };

  return (
    <div className="modal modal-open" role="dialog" aria-modal="true" aria-labelledby="tour-modal-title">
      <div className="modal-box max-w-lg">
        {/* Header */}
        <div className="text-center mb-6">
          <h3 id="tour-modal-title" className="font-bold text-2xl mb-2">
            {isFirstTime ? t("welcomeTitle") : t("manualTitle")}{" "}
            <span role="img" aria-label="clock">&#9200;</span>
          </h3>

          {isFirstTime && (
            <p className="text-lg">
              {t("greeting", { name: userName })}
            </p>
          )}
        </div>

        {/* Description */}
        <div className="text-center mb-6">
          <p className="text-base-content/80">
            {isFirstTime ? t("description") : t("manualQuestion")}
          </p>

          {isFirstTime && (
            <p className="mt-4 text-base-content/80">
              {t("tourQuestion")}
            </p>
          )}
        </div>

        {/* Info Box */}
        <div className="bg-info/15 border-l-4 border-info rounded-lg p-4 mb-6">
          <div className="flex items-start gap-3">
            <svg
              className="w-5 h-5 text-info flex-shrink-0 mt-0.5"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="10" strokeWidth="2" />
              <line x1="12" y1="16" x2="12" y2="12" strokeWidth="2" />
              <line x1="12" y1="8" x2="12.01" y2="8" strokeWidth="2" />
            </svg>
            <p className="text-sm text-base-content/80">
              {isFirstTime ? t("infoText") : t("manualInfoText")}
            </p>
          </div>
        </div>

        {/* Don't show again checkbox (only for first time) */}
        {isFirstTime && onDontShowAgain && (
          <div className="form-control mb-6">
            <label className="label cursor-pointer justify-center gap-3">
              <input
                type="checkbox"
                className="checkbox checkbox-primary checkbox-sm"
                checked={dontShowAgain}
                onChange={handleDontShowAgainChange}
              />
              <span className="label-text">{t("dontShowAgain")}</span>
            </label>
          </div>
        )}

        {/* Action Buttons */}
        <div className="flex justify-between items-center gap-4">
          <button
            onClick={handleSkip}
            className="btn btn-ghost"
          >
            {isFirstTime ? t("skip") : tCommon("cancel")}
          </button>

          <button
            onClick={handleStartTour}
            className="btn btn-success gap-2"
          >
            {isFirstTime ? (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <circle cx="12" cy="12" r="10" strokeWidth="2" />
                  <polygon points="10,8 16,12 10,16" fill="currentColor" stroke="none" />
                </svg>
                {t("startTour")}
              </>
            ) : (
              <>
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth="2"
                >
                  <path d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
                </svg>
                {t("open")}
              </>
            )}
          </button>
        </div>
      </div>
      <div className="modal-backdrop bg-black/50" onClick={handleSkip}></div>
    </div>
  );
}