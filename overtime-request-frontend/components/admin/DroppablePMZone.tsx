"use client";

import { useDroppable } from "@dnd-kit/core";
import { User } from "@/types/auth";
import { ReportingLine } from "@/lib/api/admin";

interface DroppablePMZoneProps {
  pm: User;
  assignedUsers: ReportingLine[];
  onRemoveUser: (reportingLineId: number) => void;
}

export default function DroppablePMZone({
  pm,
  assignedUsers,
  onRemoveUser
}: DroppablePMZoneProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: `pm-${pm.id}`,
    data: {
      type: "pm",
      pm: pm,
    },
  });

  return (
    <div className="card bg-base-100 shadow-md border border-success">
      <div className="card-body">
        {/* PM Header */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <div className="avatar placeholder">
              <div className="bg-success text-success-content rounded-full w-10">
                <span className="text-base font-bold">
                  {pm.displayName
                    .split(" ")
                    .map((n) => n[0])
                    .join("")
                    .toUpperCase()
                    .slice(0, 2)}
                </span>
              </div>
            </div>
            <div>
              <h5 className="font-bold">{pm.displayName}</h5>
              <p className="text-xs text-gray-500">{pm.upn}</p>
              <span className="badge badge-success badge-sm mt-1">PM</span>
            </div>
          </div>
          <div className="text-right">
            <div className="stat-value text-xl">{assignedUsers.length}</div>
            <div className="stat-desc text-xs">Team Members</div>
          </div>
        </div>

        {/* Drop Zone for Users */}
        <div
          ref={setNodeRef}
          className={`mt-3 min-h-[80px] p-3 rounded-lg border-2 border-dashed transition-all ${
            isOver
              ? "border-success bg-success/10 scale-[1.02]"
              : "border-base-300 bg-base-100"
          }`}
        >
          {assignedUsers.length > 0 ? (
            <>
              <div className="divider my-1 text-xs">Team Members</div>
              <div className="space-y-2">
                {assignedUsers.map((rl) => (
                  <div
                    key={rl.id}
                    className="flex items-center justify-between p-2 bg-base-200 rounded-lg text-sm border border-base-300"
                  >
                    <div className="flex items-center gap-2">
                      <div className="avatar placeholder">
                        <div className="bg-info text-info-content rounded-full w-6">
                          <span className="text-xs">
                            {rl.reporter.displayName
                              .split(" ")
                              .map((n) => n[0])
                              .join("")
                              .toUpperCase()
                              .slice(0, 2)}
                          </span>
                        </div>
                      </div>
                      <div>
                        <div className="font-semibold">{rl.reporter.displayName}</div>
                        <div className="text-xs text-gray-500">{rl.reporter.upn}</div>
                      </div>
                      <span className="badge badge-info badge-xs">User</span>
                    </div>
                    <button
                      onClick={() => onRemoveUser(rl.id)}
                      className="btn btn-ghost btn-xs btn-circle text-error"
                      title="Remove from PM"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M6 18L18 6M6 6l12 12"
                        />
                      </svg>
                    </button>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-gray-400 py-4">
              <svg className="w-8 h-8 mb-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M12 4v16m8-8H4"
                />
              </svg>
              <p className="text-xs">Drag users here to assign</p>
            </div>
          )}
        </div>

        {isOver && (
          <div className="alert alert-success mt-2 py-2">
            <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
              <path
                fillRule="evenodd"
                d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z"
                clipRule="evenodd"
              />
            </svg>
            <span className="text-xs">Drop to assign user to {pm.displayName}</span>
          </div>
        )}
      </div>
    </div>
  );
}
