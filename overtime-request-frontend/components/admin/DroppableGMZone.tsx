"use client";

import { useDroppable } from "@dnd-kit/core";
import { User } from "@/types/auth";
import { ReportingLine } from "@/lib/api/admin";
import DraggableUserCard from "./DraggableUserCard";

interface DroppableGMZoneProps {
  gm: User;
  assignedPMs: ReportingLine[];
  allReportingLines: ReportingLine[];
  onRemovePM: (reportingLineId: number) => void;
}

export default function DroppableGMZone({
  gm,
  assignedPMs,
  allReportingLines,
  onRemovePM
}: DroppableGMZoneProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `gm-${gm.id}`,
    data: {
      type: "gm",
      gm: gm,
    },
  });

  // Get users assigned to a specific PM (exclude Admin users)
  const getUsersForPM = (pmId: number): ReportingLine[] => {
    return allReportingLines.filter(
      (rl) =>
        rl.manager.id === pmId &&
        rl.managerRole === "PM" &&
        rl.reporter.role === "User" // Only show regular users, not Admins
    );
  };

  return (
    <div className="card bg-base-100 shadow-lg border border-primary">
      <div className="card-body">
        {/* GM Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="avatar placeholder">
              <div className="bg-primary text-primary-content rounded-full w-12">
                <span className="text-lg font-bold">
                  {gm.displayName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)}
                </span>
              </div>
            </div>
            <div>
              <h4 className="text-lg font-bold">{gm.displayName}</h4>
              <p className="text-sm text-gray-500">{gm.upn}</p>
              <span className="badge badge-primary mt-1">GM</span>
            </div>
          </div>
          <div className="text-right">
            <div className="stat-value text-2xl">{assignedPMs.length}</div>
            <div className="stat-desc">Project Managers</div>
          </div>
        </div>

        {/* Drop Zone for PMs */}
        <div
          ref={setNodeRef}
          className={`mt-4 min-h-[100px] p-4 rounded-lg border-2 border-dashed transition-all ${
            isOver
              ? "border-success bg-success/10 scale-[1.02]"
              : "border-base-300 bg-base-100"
          }`}
        >
          {assignedPMs.length > 0 ? (
            <>
              <div className="divider my-2">Direct Reports</div>
              <div className="space-y-4">
                {assignedPMs.map((rl) => {
                  const usersUnderPM = getUsersForPM(rl.reporter.id);
                  return (
                    <div key={rl.id} className="border-l-4 border-success pl-4">
                      {/* PM Card */}
                      <DraggableUserCard
                        user={rl.reporter}
                        onRemove={() => onRemovePM(rl.id)}
                        showRemoveButton={true}
                      />

                      {/* Users under this PM */}
                      {usersUnderPM.length > 0 && (
                        <div className="ml-8 mt-2 space-y-2">
                          <div className="text-xs text-gray-500 font-semibold flex items-center gap-2">
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
                              />
                            </svg>
                            Team Members ({usersUnderPM.length})
                          </div>
                          {usersUnderPM.map((userRl) => (
                            <div
                              key={userRl.id}
                              className="flex items-center gap-3 p-2 bg-base-200/50 rounded-lg text-sm"
                            >
                              <div className="avatar placeholder">
                                <div className="bg-info text-info-content rounded-full w-6">
                                  <span className="text-xs">
                                    {userRl.reporter.displayName
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")
                                      .toUpperCase()
                                      .slice(0, 2)}
                                  </span>
                                </div>
                              </div>
                              <div className="flex-1">
                                <div className="font-semibold">{userRl.reporter.displayName}</div>
                                <div className="text-xs text-gray-500">{userRl.reporter.upn}</div>
                              </div>
                              <span className="badge badge-info badge-sm">User</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-8">
              <svg className="w-12 h-12 mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <p className="text-sm">Drag PMs here to assign</p>
            </div>
          )}
        </div>

        {isOver && (
          <div className="alert alert-success mt-2">
            <svg className="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-sm">Drop to assign PM to {gm.displayName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
