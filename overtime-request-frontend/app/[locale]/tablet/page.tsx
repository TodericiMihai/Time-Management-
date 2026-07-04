"use client";

import { useState, useEffect, useCallback, useRef, useMemo } from "react";
import Image from "next/image";
import { useTranslations, useLocale } from "next-intl";
import ThemeToggle from "@/components/ThemeToggle";
import LanguageToggle from "@/components/LanguageToggle";
import { useTheme } from "@/lib/theme/ThemeContext";
import {
  getEmployeeStatuses,
  signIn,
  signOut,
  EmployeeAttendanceStatus,
} from "@/lib/api/tablet-attendance";

type ModalState =
  | { type: "none" }
  | { type: "sign-in"; employee: EmployeeAttendanceStatus }
  | { type: "sign-out"; employee: EmployeeAttendanceStatus };

export default function TabletAttendancePage() {
  const t = useTranslations("tablet");
  const locale = useLocale();
  const { isDarkMode } = useTheme();
  const [employees, setEmployees] = useState<EmployeeAttendanceStatus[]>([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState>({ type: "none" });
  const [observations, setObservations] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [hasSigned, setHasSigned] = useState(false);
  const [signInMode, setSignInMode] = useState<"choose" | "now" | "custom">("choose");
  const [signOutMode, setSignOutMode] = useState<"choose" | "custom-time" | "sign">("choose");
  const [signOutIsCustom, setSignOutIsCustom] = useState(false);
  const [customHour, setCustomHour] = useState(8);
  const [customMinute, setCustomMinute] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const isDrawingRef = useRef(false);

  const fetchEmployees = useCallback(async () => {
    try {
      const data = await getEmployeeStatuses();
      setEmployees(data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load employees");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
    const interval = setInterval(fetchEmployees, 30000);
    return () => clearInterval(interval);
  }, [fetchEmployees]);

  // --- Signature pad helpers ---
  const initCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    ctx.strokeStyle = isDarkMode ? "#ffffff" : "#1f2937";
    setHasSigned(false);
  }, [isDarkMode]);

  const getPos = (e: React.TouchEvent | React.MouseEvent, canvas: HTMLCanvasElement) => {
    const rect = canvas.getBoundingClientRect();
    if ("touches" in e) {
      return { x: e.touches[0].clientX - rect.left, y: e.touches[0].clientY - rect.top };
    }
    return { x: (e as React.MouseEvent).clientX - rect.left, y: (e as React.MouseEvent).clientY - rect.top };
  };

  const onDrawStart = (e: React.TouchEvent | React.MouseEvent) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    isDrawingRef.current = true;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = isDarkMode ? "#ffffff" : "#1f2937";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    const pos = getPos(e, canvas);
    ctx.beginPath();
    ctx.moveTo(pos.x, pos.y);
  };

  const onDrawMove = (e: React.TouchEvent | React.MouseEvent) => {
    if (!isDrawingRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    e.preventDefault();
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.strokeStyle = isDarkMode ? "#ffffff" : "#1f2937";
    const pos = getPos(e, canvas);
    ctx.lineTo(pos.x, pos.y);
    ctx.stroke();
    setHasSigned(true);
  };

  const onDrawEnd = () => {
    isDrawingRef.current = false;
  };

  const clearSignature = () => {
    initCanvas();
  };

  const handleEmployeeClick = (emp: EmployeeAttendanceStatus) => {
    const now = new Date();
    if (emp.isSignedIn) {
      setModal({ type: "sign-out", employee: emp });
      setSignOutMode("choose");
      setSignOutIsCustom(false);
      setCustomHour(now.getHours());
      setCustomMinute(0);
    } else {
      setModal({ type: "sign-in", employee: emp });
      setSignInMode("choose");
      setCustomHour(now.getHours());
      setCustomMinute(0);
    }
    setObservations("");
    setHasSigned(false);
  };

  useEffect(() => {
    if (modal.type === "sign-out" && signOutMode === "sign") {
      // Use requestAnimationFrame to ensure canvas is rendered before init
      const raf = requestAnimationFrame(() => initCanvas());
      return () => cancelAnimationFrame(raf);
    }
  }, [modal.type, signOutMode, initCanvas]);

  const handleSignIn = async (useCustomTime: boolean) => {
    if (modal.type !== "sign-in") return;
    const motive = observations.trim();
    if (useCustomTime && motive.length === 0) return;
    setSubmitting(true);
    try {
      let customTime: string | undefined;
      if (useCustomTime) {
        const now = new Date();
        const custom = new Date(now.getFullYear(), now.getMonth(), now.getDate(), customHour, customMinute);
        customTime = custom.toISOString();
      }
      await signIn(modal.employee.userId, customTime, useCustomTime ? motive : undefined);
      setModal({ type: "none" });
      await fetchEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-in failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleSignOut = async () => {
    if (modal.type !== "sign-out" || !modal.employee.activeAttendanceId) return;
    if (!hasSigned) return;
    setSubmitting(true);
    try {
      let customTime: string | undefined;
      if (signOutIsCustom) {
        const now = new Date();
        const custom = new Date(now.getFullYear(), now.getMonth(), now.getDate(), customHour, customMinute);
        customTime = custom.toISOString();
      }
      await signOut(modal.employee.activeAttendanceId, observations, customTime);
      setModal({ type: "none" });
      await fetchEmployees();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Sign-out failed");
    } finally {
      setSubmitting(false);
    }
  };

  const isCustomEndTimeValid = () => {
    if (modal.type !== "sign-out" || !modal.employee.signedInAt) return false;
    const signedIn = new Date(modal.employee.signedInAt);
    const signedInTotal = signedIn.getHours() * 60 + signedIn.getMinutes();
    const customTotal = customHour * 60 + customMinute;
    return customTotal >= signedInTotal;
  };

  const closeModal = () => {
    setModal({ type: "none" });
    setObservations("");
    setHasSigned(false);
  };

  const formatTime = (iso: string) => {
    const date = new Date(iso);
    if (isNaN(date.getTime())) return "--:--";
    return date.toLocaleTimeString(locale === "ro" ? "ro-RO" : "en-GB", {
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  const fmtTime = `${String(customHour).padStart(2, "0")}:${String(customMinute).padStart(2, "0")}`;

  const filteredEmployees = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return employees;
    return employees.filter((emp) =>
      (emp.displayName || "")
        .toLowerCase()
        .split(/\s+/)
        .some((word) => word.startsWith(query))
    );
  }, [employees, searchQuery]);

  const groupedEmployees = useMemo(() => {
    const grouped = filteredEmployees.reduce<Record<string, EmployeeAttendanceStatus[]>>((acc, emp) => {
      const letter = (emp.displayName?.[0] || "#").toUpperCase();
      if (!acc[letter]) acc[letter] = [];
      acc[letter].push(emp);
      return acc;
    }, {});
    const sortedLetters = Object.keys(grouped).sort();
    return { grouped, sortedLetters };
  }, [filteredEmployees]);

  const availableLetters = useMemo(
    () => new Set(filteredEmployees.map((emp) => (emp.displayName?.[0] || "#").toUpperCase())),
    [filteredEmployees]
  );

  // Reusable time picker
  const TimePicker = () => (
    <div className="flex items-center justify-center gap-4 mb-6">
      <div className="flex flex-col items-center">
        <span className="text-xs text-gray-400 mb-1">{t("time.hour")}</span>
        <div className="flex flex-col items-center">
          <button className="btn btn-ghost btn-sm" aria-label={t("time.increaseHour")} onClick={() => setCustomHour((h) => (h + 1) % 24)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
          </button>
          <span className="text-4xl font-bold w-16 text-center tabular-nums" aria-live="polite">{String(customHour).padStart(2, "0")}</span>
          <button className="btn btn-ghost btn-sm" aria-label={t("time.decreaseHour")} onClick={() => setCustomHour((h) => (h - 1 + 24) % 24)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>
      </div>
      <span className="text-4xl font-bold">:</span>
      <div className="flex flex-col items-center">
        <span className="text-xs text-gray-400 mb-1">{t("time.minutes")}</span>
        <div className="flex flex-col items-center">
          <button className="btn btn-ghost btn-sm" aria-label={t("time.increaseMinutes")} onClick={() => setCustomMinute((m) => (m + 5) % 60)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 15l7-7 7 7" /></svg>
          </button>
          <span className="text-4xl font-bold w-16 text-center tabular-nums" aria-live="polite">{String(customMinute).padStart(2, "0")}</span>
          <button className="btn btn-ghost btn-sm" aria-label={t("time.decreaseMinutes")} onClick={() => setCustomMinute((m) => (m - 5 + 60) % 60)}>
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
          </button>
        </div>
      </div>
    </div>
  );

  // Reusable signature section
  const SignatureSection = () => (
    <>
      {/* Falsification warning */}
      <div className="alert alert-warning mb-4">
        <svg xmlns="http://www.w3.org/2000/svg" className="stroke-current shrink-0 h-6 w-6" fill="none" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
        </svg>
        <span className="text-base font-medium">{t("signature.warning")}</span>
      </div>

      {/* Signature pad */}
      <div className="form-control mb-4">
        <label className="label">
          <span className="label-text font-medium">{t("signature.label")}</span>
          <button type="button" className="btn btn-xs btn-ghost" onClick={clearSignature}>
            {t("signature.clear")}
          </button>
        </label>
        <div className="border-2 border-base-300 rounded-lg">
          <canvas
            ref={canvasRef}
            width={400}
            height={150}
            className="w-full touch-none cursor-crosshair"
            onMouseDown={onDrawStart}
            onMouseMove={onDrawMove}
            onMouseUp={onDrawEnd}
            onMouseLeave={onDrawEnd}
            onTouchStart={onDrawStart}
            onTouchMove={onDrawMove}
            onTouchEnd={onDrawEnd}
          />
        </div>
        {!hasSigned && (
          <label className="label">
            <span className="label-text-alt text-gray-400">{t("signature.hint")}</span>
          </label>
        )}
      </div>
    </>
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-base-200 flex items-center justify-center">
        <span className="loading loading-spinner loading-lg text-primary"></span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-base-200">
      {/* Header */}
      <div className="bg-base-100 shadow-sm">
        <div className="container mx-auto px-4 py-6">
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-4">
              <div className="relative w-16 h-16">
                <Image src="/logo.png" alt="Company Logo" fill className="object-contain" priority />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-800 dark:text-white">{t("title")}</h1>
                <p className="text-gray-500 dark:text-gray-400 mt-1">{t("subtitle")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <LanguageToggle />
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        {error && (
          <div className="alert alert-error mb-6">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
            </svg>
            <span>{error}</span>
            <button className="btn btn-sm btn-ghost" aria-label={t("dismissError")} onClick={() => setError(null)}>✕</button>
          </div>
        )}

        {/* Search bar */}
        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <svg
              className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400 pointer-events-none"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-4.35-4.35M10 18a8 8 0 1 1 0-16 8 8 0 0 1 0 16z" />
            </svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={t("search.placeholder")}
              aria-label={t("search.label")}
              className="input input-bordered w-full pl-12 pr-10 h-12 text-base rounded-lg bg-base-100 border-2 border-base-300 focus:border-primary shadow-sm"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label={t("search.clear")}
                className="absolute right-3 top-1/2 -translate-y-1/2 btn btn-ghost btn-sm"
              >
                ✕
              </button>
            )}
            {searchQuery && groupedEmployees.sortedLetters.length === 0 && (
              <p className="text-sm text-gray-500 dark:text-gray-400 mt-3">
                {t("search.noResults")}
              </p>
            )}
          </div>
          {/* Spacer to align with alphabet sidebar width */}
          <div className="w-9" aria-hidden="true" />
        </div>

        {/* Employee grid grouped by letter + alphabet sidebar */}
        <div className="flex gap-4">
          <div className="flex-1">
            {groupedEmployees.sortedLetters.map((letter) => (
              <div key={letter} id={`letter-${letter}`} className="mb-6">
                <h2 className="text-2xl font-bold text-primary mb-3 pl-1">{letter}</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {groupedEmployees.grouped[letter].map((emp) => (
                    <button
                      key={emp.userId}
                      onClick={() => handleEmployeeClick(emp)}
                      className={`relative flex flex-col items-center justify-center p-6 rounded-lg shadow-md transition-all active:scale-95 min-h-[120px] ${
                        emp.isSignedIn
                          ? "bg-emerald-50 dark:bg-emerald-900/20 border-2 border-emerald-400 dark:border-emerald-600 hover:bg-emerald-100 dark:hover:bg-emerald-900/30"
                          : "bg-base-100 border-2 border-base-300 hover:border-primary hover:bg-primary/5"
                      }`}
                    >
                      <div className={`absolute top-3 right-3 w-3 h-3 rounded-full ${emp.isSignedIn ? "bg-emerald-500" : "bg-gray-500"}`} />
                      <span className="text-lg font-semibold text-gray-800 dark:text-white text-center">{emp.displayName}</span>
                      {emp.isSignedIn && emp.signedInAt && (
                        <span className="text-sm text-emerald-600 dark:text-emerald-400 mt-1">
                          {t("status.presentSince", { time: formatTime(emp.signedInAt) })}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>

          {/* Alphabet sidebar */}
          <div className="sticky top-4 self-start flex flex-col items-center gap-1 py-2 px-1 bg-base-100 rounded-lg shadow-md">
            {"ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").map((letter) => (
              <button
                key={letter}
                disabled={!availableLetters.has(letter)}
                onClick={() => document.getElementById(`letter-${letter}`)?.scrollIntoView({ behavior: "smooth", block: "start" })}
                className={`text-xs font-bold w-7 h-7 rounded flex items-center justify-center transition-colors ${
                  availableLetters.has(letter)
                    ? "text-primary hover:bg-primary/10 cursor-pointer"
                    : "text-gray-400 dark:text-gray-600 cursor-default"
                }`}
              >
                {letter}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Sign-In Modal */}
      {modal.type === "sign-in" && (
        <div className="modal modal-open">
          <div className="modal-box bg-base-100">
            <h3 className="font-bold text-xl mb-4 text-gray-800 dark:text-white">{t("signIn.title")}</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-6">
              <span className="font-semibold text-gray-800 dark:text-white">{modal.employee.displayName}</span>,{" "}
              {t("signIn.question")}
            </p>

            {signInMode === "choose" && (
              <div className="flex flex-col gap-3">
                <button className="btn btn-primary btn-lg" onClick={() => handleSignIn(false)} disabled={submitting}>
                  {submitting ? <span className="loading loading-spinner loading-sm"></span> : t("signIn.now")}
                </button>
                <button className="btn btn-outline btn-lg" onClick={() => setSignInMode("custom")} disabled={submitting}>
                  {t("signIn.otherTime")}
                </button>
                <button className="btn btn-ghost btn-sm mt-2" onClick={closeModal} disabled={submitting}>
                  {t("signIn.cancel")}
                </button>
              </div>
            )}

            {signInMode === "custom" && (
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{t("signIn.selectTime")}</p>
                <TimePicker />

                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-medium">
                      {t("signIn.motive")} <span className="text-error">*</span>
                    </span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    placeholder={t("signIn.motivePlaceholder")}
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    maxLength={2000}
                    required
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-400 ml-auto">{observations.length} / 2000</span>
                  </label>
                </div>

                <div className="modal-action">
                  <button className="btn btn-ghost" onClick={() => setSignInMode("choose")} disabled={submitting}>
                    {t("back")}
                  </button>
                  <button
                    className="btn btn-primary"
                    onClick={() => handleSignIn(true)}
                    disabled={submitting || observations.trim().length === 0}
                  >
                    {submitting ? <span className="loading loading-spinner loading-sm"></span> : t("signIn.confirmAt", { time: fmtTime })}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="modal-backdrop" onClick={closeModal} />
        </div>
      )}

      {/* Sign-Out Modal */}
      {modal.type === "sign-out" && (
        <div className="modal modal-open">
          <div className="modal-box bg-base-100">
            <h3 className="font-bold text-xl mb-4 text-gray-800 dark:text-white">{t("signOut.title")}</h3>
            <p className="text-gray-500 dark:text-gray-400 mb-4">
              <span className="font-semibold text-gray-800 dark:text-white">{modal.employee.displayName}</span>,{" "}
              {t("signOut.question")}
            </p>

            {signOutMode === "choose" && (
              <div className="flex flex-col gap-3">
                <button className="btn btn-primary btn-lg" onClick={() => { setSignOutIsCustom(false); setSignOutMode("sign"); }} disabled={submitting}>
                  {t("signOut.now")}
                </button>
                <button className="btn btn-outline btn-lg" onClick={() => { setSignOutIsCustom(true); setSignOutMode("custom-time"); }} disabled={submitting}>
                  {t("signOut.otherTime")}
                </button>
                <button className="btn btn-ghost btn-sm mt-2" onClick={closeModal} disabled={submitting}>
                  {t("signIn.cancel")}
                </button>
              </div>
            )}

            {signOutMode === "custom-time" && (
              <div>
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">{t("signOut.selectTime")}</p>
                <TimePicker />

                {!isCustomEndTimeValid() && modal.employee.signedInAt && (
                  <p className="text-error text-sm text-center mb-4">
                    {t("signOut.invalidTime", { time: formatTime(modal.employee.signedInAt) })}
                  </p>
                )}

                <div className="form-control mb-4">
                  <label className="label">
                    <span className="label-text font-medium">{t("signOut.observations")}</span>
                  </label>
                  <textarea
                    className="textarea textarea-bordered h-24"
                    placeholder={t("signOut.observationsPlaceholder")}
                    value={observations}
                    onChange={(e) => setObservations(e.target.value)}
                    maxLength={2000}
                  />
                  <label className="label">
                    <span className="label-text-alt text-gray-400 ml-auto">{observations.length} / 2000</span>
                  </label>
                </div>

                <div className="modal-action">
                  <button className="btn btn-ghost" onClick={() => setSignOutMode("choose")} disabled={submitting}>
                    {t("back")}
                  </button>
                  <button className="btn btn-primary" onClick={() => setSignOutMode("sign")} disabled={!isCustomEndTimeValid()}>
                    {t("signOut.continue")}
                  </button>
                </div>
              </div>
            )}

            {signOutMode === "sign" && (
              <div>
                {signOutIsCustom && (
                  <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
                    {t("signOut.departureAt", { time: fmtTime })}
                  </p>
                )}

                <SignatureSection />

                <div className="modal-action">
                  <button className="btn btn-ghost" onClick={() => setSignOutMode(signOutIsCustom ? "custom-time" : "choose")} disabled={submitting}>
                    {t("back")}
                  </button>
                  <button className="btn btn-primary" onClick={handleSignOut} disabled={submitting || !hasSigned}>
                    {submitting ? <span className="loading loading-spinner loading-sm"></span> : t("signOut.confirm")}
                  </button>
                </div>
              </div>
            )}
          </div>
          <div className="modal-backdrop" onClick={closeModal} />
        </div>
      )}
    </div>
  );
}
