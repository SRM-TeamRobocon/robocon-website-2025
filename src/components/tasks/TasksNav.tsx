"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Inbox, ClipboardPlus, RefreshCw } from "lucide-react";
import type { SessionRole } from "@/lib/session";

interface TasksNavProps {
  role: SessionRole | null;
  canAssign?: boolean;
  inboxCount?: number;
  reviewCount?: number;
  onRefresh?: () => void;
  refreshing?: boolean;
}

export function TasksNav({
  role,
  canAssign,
  inboxCount,
  reviewCount,
  onRefresh,
  refreshing,
}: TasksNavProps) {
  const pathname = usePathname();
  const isLeadOrAdmin = Boolean(canAssign ?? (role === "lead" || role === "admin"));
  const onInbox = pathname === "/dashboard/tasks";
  const onAssign = pathname.startsWith("/dashboard/tasks/assign");

  return (
    <div className="mb-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/10 pb-4">
        <div>
          <div className="flex items-center gap-2.5">
            <span className="w-2.5 h-2.5 bg-red inline-block shrink-0" />
            <h1 className="text-2xl sm:text-3xl font-bold text-white tracking-tight uppercase">
              Tasks
            </h1>
            {isLeadOrAdmin && (
              <span className="border border-red/40 bg-red/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red">
                {role === "lead" || role === "admin" ? "Team Lead" : "Task Assigner"}
              </span>
            )}
          </div>
          <p className="text-xs text-gray-400 mt-1">
            {isLeadOrAdmin
              ? "Track assigned work in your inbox, assign points tasks, and verify member submissions."
              : "View assigned tasks, post progress updates, submit completions, and earn verified points."}
          </p>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 self-start sm:self-auto border border-white/15 bg-black px-3.5 py-2 text-xs font-bold uppercase tracking-wider text-gray-200 hover:border-white/35 hover:text-white transition-colors disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? "animate-spin" : ""}`} />
            Refresh
          </button>
        )}
      </div>

      {/* Sub-navigation tabs: Members see Inbox; Team Leads see both Inbox & Assign/Verify */}
      <div className="flex flex-wrap items-center gap-1 border-b border-white/10 pb-2">
        <Link
          href="/dashboard/tasks"
          className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
            onInbox
              ? "bg-white/10 text-white border-b-2 border-red"
              : "text-gray-400 hover:text-white hover:bg-white/5"
          }`}
        >
          <Inbox className="w-3.5 h-3.5" />
          Task Inbox
          {typeof inboxCount === "number" && inboxCount > 0 && (
            <span className="bg-red/20 border border-red/40 px-1.5 py-0.5 text-[10px] text-red tabular-nums">
              {inboxCount}
            </span>
          )}
        </Link>

        {isLeadOrAdmin && (
          <Link
            href="/dashboard/tasks/assign"
            className={`inline-flex items-center gap-2 px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-colors ${
              onAssign
                ? "bg-white/10 text-white border-b-2 border-red"
                : "text-gray-400 hover:text-white hover:bg-white/5"
            }`}
          >
            <ClipboardPlus className="w-3.5 h-3.5" />
            Assign & Verify
            {typeof reviewCount === "number" && reviewCount > 0 && (
              <span className="bg-amber-500/20 border border-amber-500/40 px-1.5 py-0.5 text-[10px] text-amber-300 tabular-nums">
                {reviewCount}
              </span>
            )}
          </Link>
        )}
      </div>
    </div>
  );
}
