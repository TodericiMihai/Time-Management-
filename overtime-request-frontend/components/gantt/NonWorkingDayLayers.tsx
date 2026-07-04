"use client";

interface ColumnLike {
  nonWorking?: boolean;
}

const COLUMN_MIN_WIDTH = "50px";

// Above task bars (default z-[1], z-[20] on hover); tooltip is portal'd so it stays on top.
const NON_WORKING_OVERLAY_Z = 25;

export function NonWorkingDayGrid({ columns }: { columns: ColumnLike[] }) {
  return (
    <div aria-hidden="true" className="absolute inset-0 flex pointer-events-none">
      {columns.map((col, i) => (
        <div
          key={i}
          className={`flex-1 border-r border-base-200 last:border-r-0 ${
            col.nonWorking ? "bg-[#EE005F]/5" : ""
          }`}
          style={{ minWidth: COLUMN_MIN_WIDTH }}
        />
      ))}
    </div>
  );
}

export function NonWorkingDayOverlay({ columns }: { columns: ColumnLike[] }) {
  return (
    <div
      aria-hidden="true"
      className="absolute inset-0 flex pointer-events-none"
      style={{ zIndex: NON_WORKING_OVERLAY_Z }}
    >
      {columns.map((col, i) => (
        <div
          key={i}
          className={`flex-1 ${col.nonWorking ? "bg-base-100/60" : ""}`}
          style={{ minWidth: COLUMN_MIN_WIDTH }}
        />
      ))}
    </div>
  );
}
