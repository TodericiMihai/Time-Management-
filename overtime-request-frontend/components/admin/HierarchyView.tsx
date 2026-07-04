"use client";

import { DndContext, DragEndEvent, DragOverlay, DragStartEvent } from "@dnd-kit/core";
import { useState } from "react";
import { User } from "@/types/auth";
import { ReportingLine } from "@/lib/api/admin";
import DroppableGMZone from "./DroppableGMZone";
import DroppablePMZone from "./DroppablePMZone";
import DraggableUserCard from "./DraggableUserCard";
import DraggableUser from "./DraggableUser";

interface HierarchyViewProps {
  users: User[];
  reportingLines: ReportingLine[];
  onAssignPMToGM: (pmId: number, gmId: number) => void;
  onAssignUserToPM: (userId: number, pmId: number) => void;
  onRemoveReportingLine: (reportingLineId: number) => void;
}

export default function HierarchyView({
  users,
  reportingLines,
  onAssignPMToGM,
  onAssignUserToPM,
  onRemoveReportingLine,
}: HierarchyViewProps) {
  const [activeDragUser, setActiveDragUser] = useState<User | null>(null);
  const [activeDragType, setActiveDragType] = useState<"pm" | "user" | null>(null);

  // Filter users by role
  const gms = users.filter((u) => u.role === "GM" && u.isActive);
  const pms = users.filter((u) => u.role === "PM" && u.isActive);
  const regularUsers = users.filter((u) => u.role === "User" && u.isActive);

  // Get PMs assigned to each GM
  const getPMsForGM = (gmId: number): ReportingLine[] => {
    return reportingLines.filter(
      (rl) => rl.manager.id === gmId && rl.managerRole === "GM"
    );
  };

  // Get unassigned PMs (PMs without a GM)
  const getUnassignedPMs = (): User[] => {
    const assignedPMIds = reportingLines
      .filter((rl) => rl.managerRole === "GM")
      .map((rl) => rl.reporter.id);
    return pms.filter((pm) => !assignedPMIds.includes(pm.id));
  };

  // Get Users assigned to a specific PM
  const getUsersForPM = (pmId: number): ReportingLine[] => {
    return reportingLines.filter(
      (rl) => rl.manager.id === pmId && rl.managerRole === "PM"
    );
  };

  // Get unassigned Users (Users without a PM)
  const getUnassignedUsers = (): User[] => {
    const assignedUserIds = reportingLines
      .filter((rl) => rl.managerRole === "PM")
      .map((rl) => rl.reporter.id);
    return regularUsers.filter((user) => !assignedUserIds.includes(user.id));
  };

  const unassignedPMs = getUnassignedPMs();
  const unassignedUsers = getUnassignedUsers();

  // Handle drag start
  const handleDragStart = (event: DragStartEvent) => {
    const { active } = event;
    if (active.data.current?.type === "pm") {
      setActiveDragUser(active.data.current.user);
      setActiveDragType("pm");
    } else if (active.data.current?.type === "user") {
      setActiveDragUser(active.data.current.user);
      setActiveDragType("user");
    }
  };

  // Handle drag end
  const handleDragEnd = (event: DragEndEvent) => {
    const { active, over } = event;
    setActiveDragUser(null);
    setActiveDragType(null);

    if (!over) return;

    // Check if we're dropping a PM onto a GM
    if (active.data.current?.type === "pm" && over.data.current?.type === "gm") {
      const pm = active.data.current.user as User;
      const gm = over.data.current.gm as User;

      // Check if PM is already assigned to this GM
      const existingAssignment = reportingLines.find(
        (rl) =>
          rl.reporter.id === pm.id &&
          rl.manager.id === gm.id &&
          rl.managerRole === "GM"
      );

      if (!existingAssignment) {
        onAssignPMToGM(pm.id, gm.id);
      }
    }

    // Check if we're dropping a User onto a PM
    if (active.data.current?.type === "user" && over.data.current?.type === "pm") {
      const user = active.data.current.user as User;
      const pm = over.data.current.pm as User;

      // Check if User is already assigned to this PM
      const existingAssignment = reportingLines.find(
        (rl) =>
          rl.reporter.id === user.id &&
          rl.manager.id === pm.id &&
          rl.managerRole === "PM"
      );

      if (!existingAssignment) {
        onAssignUserToPM(user.id, pm.id);
      }
    }
  };

  return (
    <DndContext onDragStart={handleDragStart} onDragEnd={handleDragEnd}>
      <div className="space-y-6">
        {/* Info Card */}
        <div className="alert alert-info">
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
            />
          </svg>
          <div>
            <div className="font-semibold">Drag & Drop Hierarchy Management</div>
            <div className="text-sm">
              Drag PMs from the unassigned section below and drop them onto a GM card to establish
              reporting relationships.
            </div>
          </div>
        </div>

        {/* GMs Section */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4"
              />
            </svg>
            General Managers ({gms.length})
          </h3>

          {gms.length === 0 ? (
            <div className="card bg-base-200">
              <div className="card-body text-center py-8 text-gray-500">
                No General Managers found. Assign the GM role to users in the Users section.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4">
              {gms.map((gm) => {
                const assignedPMs = getPMsForGM(gm.id);
                return (
                  <DroppableGMZone
                    key={gm.id}
                    gm={gm}
                    assignedPMs={assignedPMs}
                    allReportingLines={reportingLines}
                    onRemovePM={onRemoveReportingLine}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Unassigned PMs Section */}
        {unassignedPMs.length > 0 && (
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
                <h3 className="text-lg font-bold">
                  Unassigned Project Managers ({unassignedPMs.length})
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Drag these PMs to a GM card above to establish the reporting hierarchy.
              </p>

              <div className="space-y-2">
                {unassignedPMs.map((pm) => (
                  <DraggableUserCard key={pm.id} user={pm} showRemoveButton={false} />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* PMs Section */}
        <div className="space-y-4">
          <h3 className="text-xl font-bold flex items-center gap-2">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            Project Managers & Teams ({pms.length})
          </h3>

          {pms.length === 0 ? (
            <div className="card bg-base-200">
              <div className="card-body text-center py-8 text-gray-500">
                No Project Managers found. Assign the PM role to users in the Users section.
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pms.map((pm) => {
                const assignedUsers = getUsersForPM(pm.id);
                return (
                  <DroppablePMZone
                    key={pm.id}
                    pm={pm}
                    assignedUsers={assignedUsers}
                    onRemoveUser={onRemoveReportingLine}
                  />
                );
              })}
            </div>
          )}
        </div>

        {/* Unassigned Users Section */}
        {unassignedUsers.length > 0 && (
          <div className="card bg-info/10 border border-info">
            <div className="card-body">
              <div className="flex items-center gap-2 mb-2">
                <svg
                  className="w-6 h-6 text-info"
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
                <h3 className="text-lg font-bold">
                  Unassigned Users ({unassignedUsers.length})
                </h3>
              </div>
              <p className="text-sm text-gray-600 mb-4">
                Drag these users to a PM card above to assign them to a project manager.
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2">
                {unassignedUsers.map((user) => (
                  <DraggableUser key={user.id} user={user} />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Drag Overlay - Shows what you're dragging */}
      <DragOverlay>
        {activeDragUser && activeDragType === "pm" ? (
          <div className="rotate-3 scale-105">
            <DraggableUserCard user={activeDragUser} showRemoveButton={false} />
          </div>
        ) : activeDragUser && activeDragType === "user" ? (
          <div className="rotate-3 scale-105">
            <DraggableUser user={activeDragUser} />
          </div>
        ) : null}
      </DragOverlay>
    </DndContext>
  );
}
