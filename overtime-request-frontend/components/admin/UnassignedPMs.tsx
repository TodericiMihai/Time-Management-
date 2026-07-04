"use client";

import { User } from "@/types/auth";

interface UnassignedPMsProps {
  unassignedPMs: User[];
  availableGMs: User[];
  onAssignPMToGM: (pmId: number, gmId: number) => void;
}

export default function UnassignedPMs({
  unassignedPMs,
  availableGMs,
  onAssignPMToGM,
}: UnassignedPMsProps) {
  if (unassignedPMs.length === 0) {
    return null;
  }

  return (
    <div className="card bg-warning/10 border border-warning">
      <div className="card-body">
        <div className="flex items-center gap-2 mb-2">
          <svg
            className="w-6 h-6 text-warning"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"
            />
          </svg>
          <h3 className="text-lg font-bold">Unassigned Project Managers ({unassignedPMs.length})</h3>
        </div>
        <p className="text-sm text-gray-600 mb-4">
          These PMs don't have a GM assigned yet. Assign them to establish the reporting hierarchy.
        </p>

        <div className="space-y-2">
          {unassignedPMs.map((pm) => (
            <div
              key={pm.id}
              className="flex items-center justify-between p-3 bg-base-100 rounded-lg border border-warning/20"
            >
              <div className="flex items-center gap-3">
                <div className="avatar placeholder">
                  <div className="bg-warning text-warning-content rounded-full w-10">
                    <span className="text-sm">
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
                  <div className="font-semibold">{pm.displayName}</div>
                  <div className="text-sm text-gray-500">{pm.upn}</div>
                </div>
                <span className="badge badge-success">PM</span>
              </div>

              {availableGMs.length > 0 ? (
                <details className="dropdown dropdown-end">
                  <summary className="btn btn-sm btn-outline gap-2">
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M12 6v6m0 0v6m0-6h6m-6 0H6"
                      />
                    </svg>
                    Assign to GM
                  </summary>
                  <ul className="dropdown-content menu bg-base-100 rounded-box z-10 w-64 p-2 shadow-lg border mt-1">
                    {availableGMs.map((gm) => (
                      <li key={gm.id}>
                        <button onClick={() => onAssignPMToGM(pm.id, gm.id)}>
                          <div className="flex items-center gap-2">
                            <div className="avatar placeholder">
                              <div className="bg-primary text-primary-content rounded-full w-6">
                                <span className="text-xs">
                                  {gm.displayName
                                    .split(" ")
                                    .map((n) => n[0])
                                    .join("")
                                    .toUpperCase()
                                    .slice(0, 2)}
                                </span>
                              </div>
                            </div>
                            <div className="text-left">
                              <div className="font-semibold text-sm">{gm.displayName}</div>
                              <div className="text-xs text-gray-500">{gm.upn}</div>
                            </div>
                          </div>
                        </button>
                      </li>
                    ))}
                  </ul>
                </details>
              ) : (
                <div className="text-sm text-error">No GMs available</div>
              )}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
