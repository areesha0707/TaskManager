import React from "react";

const STYLES = {
  pending: "bg-amber-500/10 text-amber-400 border border-amber-500/20",
  "in-progress": "bg-blue-500/10 text-blue-400 border border-blue-500/20",
  completed: "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20",
};

export default function StatusBadge({ status }) {
  const cls = STYLES[status] || STYLES.pending;
  return (
    <span
      data-testid={`status-badge-${status}`}
      className={`text-[10px] uppercase tracking-[0.25em] px-2 py-1 rounded-sm ${cls}`}
    >
      {status}
    </span>
  );
}

export const TODO_STATUSES = ["pending", "in-progress", "completed"];
