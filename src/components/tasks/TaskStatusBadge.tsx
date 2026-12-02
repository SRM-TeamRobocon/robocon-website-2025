"use client";

import React from "react";
import { CheckCircle2, Clock, AlertCircle, CircleDashed, RotateCcw, ShieldCheck, ExternalLink } from "lucide-react";
import type { TaskEvent, TaskPriority, TaskStatus } from "@/lib/tasks";

export const STATUS_META: Record<
  TaskStatus,
  { label: string; badgeClass: string; icon: React.ElementType }
> = {
  assigned: {
    label: "Assigned",
    badgeClass: "bg-white/5 text-gray-300 border-white/20",
    icon: CircleDashed,
  },
  in_progress: {
    label: "In Progress",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/35",
    icon: Clock,
  },
  pending_verification: {
    label: "Awaiting Verification",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/40",
    icon: ShieldCheck,
  },
  changes_requested: {
    label: "Changes Requested",
    badgeClass: "bg-red/20 text-red border-red/40",
    icon: RotateCcw,
  },
  verified: {
    label: "Verified",
    badgeClass: "bg-emerald-500/15 text-emerald-300 border-emerald-500/40",
    icon: CheckCircle2,
  },
};

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; badgeClass: string; barClass: string }
> = {
  low: {
    label: "Low",
    badgeClass: "bg-white/5 text-gray-400 border-white/15",
    barClass: "bg-gray-500",
  },
  medium: {
    label: "Medium",
    badgeClass: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    barClass: "bg-sky-400",
  },
  high: {
    label: "High",
    badgeClass: "bg-amber-500/15 text-amber-300 border-amber-500/35",
    barClass: "bg-amber-400",
  },
  urgent: {
    label: "Urgent",
    badgeClass: "bg-red/20 text-red border-red/40",
    barClass: "bg-red",
  },
};

export function TaskStatusBadge({ status }: { status: TaskStatus }) {
  const meta = STATUS_META[status];
  const Icon = meta.icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${meta.badgeClass}`}
    >
      <Icon className="w-3 h-3 shrink-0" />
      {meta.label}
    </span>
  );
}

export function TaskPriorityBadge({ priority }: { priority: TaskPriority }) {
  const meta = PRIORITY_META[priority];
  return (
    <span
      className={`inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider border ${meta.badgeClass}`}
    >
      {priority === "urgent" && <AlertCircle className="w-2.5 h-2.5 shrink-0" />}
      {meta.label}
    </span>
  );
}

export function formatTaskDate(value: string | null | undefined): string {
  if (!value) return "No due date";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "No due date";
  return date.toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatTaskDateTime(value: string | null | undefined): string {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-IN", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

const EVENT_LABEL: Record<TaskEvent["action"], string> = {
  assigned: "Task Assigned",
  progress_updated: "Progress Update",
  submitted_done: "Marked as Done",
  update_verified: "Update Verified",
  changes_requested: "Changes Requested",
  verified: "Completion Verified",
  edited: "Details Updated",
};

export function TaskActivityTimeline({ events }: { events: TaskEvent[] }) {
  const ordered = [...events].reverse();

  return (
    <div className="space-y-2.5">
      {ordered.map((evt) => {
        const isPositiveLead = evt.action === "verified" || evt.action === "update_verified";
        const isChanges = evt.action === "changes_requested";
        const isSubmission = evt.action === "submitted_done";

        return (
          <div
            key={evt.id}
            className={`border p-3 text-xs ${
              isPositiveLead
                ? "border-emerald-500/30 bg-emerald-500/[0.06]"
                : isChanges
                  ? "border-red/35 bg-red/[0.06]"
                  : isSubmission
                    ? "border-amber-500/30 bg-amber-500/[0.05]"
                    : "border-white/10 bg-black/50"
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold uppercase tracking-wider text-white">
                  {EVENT_LABEL[evt.action]}
                </span>
                <span className="text-gray-400">by {evt.actorName}</span>
                {typeof evt.progressPercent === "number" && (
                  <span className="border border-white/15 bg-white/5 px-1.5 py-0.5 text-[10px] font-bold text-gray-200 tabular-nums">
                    {evt.progressPercent}%
                  </span>
                )}
                {(evt.action === "progress_updated" || evt.action === "submitted_done") && (
                  <span
                    className={`border px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                      evt.verified
                        ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                        : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                    }`}
                  >
                    {evt.verified ? "Lead Verified" : "Pending Verification"}
                  </span>
                )}
                {typeof evt.pointsAwarded === "number" && evt.pointsAwarded > 0 && (
                  <span className="border border-emerald-500/40 bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold text-emerald-300 tabular-nums">
                    +{evt.pointsAwarded} PTS
                  </span>
                )}
              </div>
              <span className="text-[11px] text-gray-500 tabular-nums">
                {formatTaskDateTime(evt.at)}
              </span>
            </div>

            {evt.note && (
              <p className="mt-2 whitespace-pre-wrap break-words text-gray-300 leading-relaxed">
                {evt.note}
              </p>
            )}

            {evt.proofUrl && (
              <a
                href={evt.proofUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-2 inline-flex items-center gap-1 text-[11px] font-bold text-sky-400 hover:underline break-all"
              >
                <ExternalLink className="w-3 h-3 shrink-0" />
                {evt.proofUrl}
              </a>
            )}
          </div>
        );
      })}
    </div>
  );
}
