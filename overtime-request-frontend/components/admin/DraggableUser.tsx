"use client";

import { useDraggable } from "@dnd-kit/core";
import { CSS } from "@dnd-kit/utilities";
import { User } from "@/types/auth";

interface DraggableUserProps {
  user: User;
}

export default function DraggableUser({ user }: DraggableUserProps) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `user-${user.id}`,
    data: {
      type: "user",
      user: user,
    },
  });

  const style = {
    transform: CSS.Translate.toString(transform),
    opacity: isDragging ? 0.5 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={`flex items-center gap-3 p-3 bg-base-200 rounded-lg border ${
        isDragging ? "border-info border-2 shadow-lg" : "border-base-300"
      } transition-all cursor-move`}
      {...listeners}
      {...attributes}
    >
      {/* Drag Handle Icon */}
      <svg
        className="w-5 h-5 text-gray-400"
        fill="none"
        stroke="currentColor"
        viewBox="0 0 24 24"
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4 6h16M4 12h16M4 18h16"
        />
      </svg>

      <div className="avatar placeholder">
        <div className="bg-info text-info-content rounded-full w-8">
          <span className="text-xs">
            {user.displayName
              .split(" ")
              .map((n) => n[0])
              .join("")
              .toUpperCase()
              .slice(0, 2)}
          </span>
        </div>
      </div>
      <div className="flex-1">
        <div className="font-semibold">{user.displayName}</div>
        <div className="text-xs text-gray-500">{user.upn}</div>
      </div>
      <span className="badge badge-info badge-sm">User</span>
    </div>
  );
}
