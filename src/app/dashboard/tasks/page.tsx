"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  Clock,
  ShieldCheck,
  Trophy,
  Search,
  Send,
  CheckCheck,
  AlertTriangle,
  ExternalLink,
  CalendarClock,
  UserCheck,
  ArrowRight,
  Inbox,
} from "lucide-react";
import { DashboardTasksSkeleton, TaskSplitWorkspaceSkeleton } from "@/components/ui/RoboconSkeleton";
import { LoadingCountUp } from "@/components/ui/CountUp";
import { useRoleGate } from "@/hooks/use-require-role";
import type {
  LeaderboardEntry,
  TaskActor,
  TaskPriority,
  TeamTask,
} from "@/lib/tasks";
import { isTaskOverdue } from "@/lib/tasks";
import { TasksNav } from "@/components/tasks/TasksNav";
import { TaskLeaderboard } from "@/components/tasks/TaskLeaderboard";
import {
  PRIORITY_META,
  TaskActivityTimeline,
  TaskPriorityBadge,
  TaskStatusBadge,
  formatTaskDate,
  formatTaskDateTime,
} from "@/components/tasks/TaskStatusBadge";

type InboxTab = "active" | "pending_verification" | "verified" | "all";

interface InboxSummary {
  totalPoints: number;
  tasksCompleted: number;
  rank: number | null;
  totalMembers: number;
  activeCount: number;
  pendingVerificationCount: number;
  verifiedCount: number;
}

export default function TasksInboxPage() {
  const { ready, role } = useRoleGate(["member", "lead", "admin"]);

  const [actor, setActor] = useState<TaskActor | null>(null);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [summary, setSummary] = useState<InboxSummary>({
    totalPoints: 0,
    tasksCompleted: 0,
    rank: null,
    totalMembers: 0,
    activeCount: 0,
    pendingVerificationCount: 0,
    verifiedCount: 0,
  });

  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [tab, setTab] = useState<InboxTab>("active");
  const [search, setSearch] = useState("");
  const [priorityFilter, setPriorityFilter] = useState<"all" | TaskPriority>("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  // Member action form states
  const [progressPercent, setProgressPercent] = useState<number>(25);
  const [progressNote, setProgressNote] = useState("");
  const [progressProofUrl, setProgressProofUrl] = useState("");
  const [doneNote, setDoneNote] = useState("");
  const [doneProofUrl, setDoneProofUrl] = useState("");
  const [submittingAction, setSubmittingAction] = useState<"progress" | "done" | null>(null);

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/member/tasks", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MIGRATION_PENDING") {
          setMigrationPending(true);
        }
        setErrorMsg(data.error || "Could not load task inbox.");
        return;
      }
      setMigrationPending(Boolean(data.migrationPending));
      setActor(data.actor);
      setTasks(data.tasks || []);
      setLeaderboard(data.leaderboard || []);
      if (data.mySummary) setSummary(data.mySummary);
    } catch {
      setErrorMsg("Could not reach the server. Please try again.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void loadInbox();
  }, [ready, loadInbox]);

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      if (
        tab === "active" &&
        task.status !== "assigned" &&
        task.status !== "in_progress" &&
        task.status !== "changes_requested"
      ) {
        return false;
      }
      if (tab === "pending_verification" && task.status !== "pending_verification") {
        return false;
      }
      if (tab === "verified" && task.status !== "verified") {
        return false;
      }
      if (priorityFilter !== "all" && task.priority !== priorityFilter) {
        return false;
      }
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !task.description.toLowerCase().includes(q) &&
        !task.created_by_name.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, tab, priorityFilter, search]);

  const selectedTask = useMemo(() => {
    if (filteredTasks.length === 0) return null;
    return filteredTasks.find((t) => t.id === selectedId) ?? filteredTasks[0];
  }, [filteredTasks, selectedId]);

  // Sync form defaults when switching selected task
  useEffect(() => {
    if (!selectedTask) return;
    setProgressPercent(Math.min(95, Math.max(selectedTask.progress_percent, 10)));
    setProgressNote("");
    setProgressProofUrl("");
    setDoneNote("");
    setDoneProofUrl("");
  }, [selectedTask?.id]);

  const applyUpdatedTask = (updated: TeamTask) => {
    setTasks((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
    void loadInbox();
  };

  const handleUpdateProgress = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!progressNote.trim()) {
      toast.error("Write a short progress update note.");
      return;
    }

    setSubmittingAction("progress");
    try {
      const res = await fetch(`/api/member/tasks/${selectedTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "update_progress",
          progressPercent: Math.min(99, Math.max(0, Math.round(progressPercent))),
          note: progressNote.trim(),
          proofUrl: progressProofUrl.trim(),
          version: selectedTask.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update progress.");
        return;
      }
      toast.success("Progress update sent to lead.");
      setProgressNote("");
      setProgressProofUrl("");
      applyUpdatedTask(data.task);
    } catch {
      toast.error("Network error updating progress.");
    } finally {
      setSubmittingAction(null);
    }
  };

  const handleMarkDone = async () => {
    if (!selectedTask) return;
    setSubmittingAction("done");
    try {
      const res = await fetch(`/api/member/tasks/${selectedTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "mark_done",
          note: doneNote.trim(),
          proofUrl: doneProofUrl.trim(),
          version: selectedTask.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not submit task.");
        return;
      }
      toast.success(`Marked done! ${selectedTask.created_by_name} will verify it for +${selectedTask.points} pts.`);
      setDoneNote("");
      setDoneProofUrl("");
      applyUpdatedTask(data.task);
    } catch {
      toast.error("Network error marking task as done.");
    } finally {
      setSubmittingAction(null);
    }
  };

  if (!ready) return <DashboardTasksSkeleton />;

  const isStaffWithoutMemberAccount = actor && !actor.memberId;

  return (
    <div className="space-y-6">
      <TasksNav
        role={role}
        canAssign={actor?.canAssign}
        inboxCount={summary.activeCount}
        onRefresh={() => void loadInbox()}
        refreshing={loading}
      />

      {migrationPending && (
        <div className="border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200 flex items-start gap-3">
          <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold uppercase tracking-wider text-amber-300">
              Database Setup Needed
            </p>
            <p className="mt-1 text-amber-100/90">
              Run <code className="bg-black/60 px-1.5 py-0.5">supabase/tasks.sql</code> in the Supabase SQL Editor (or run <code className="bg-black/60 px-1.5 py-0.5">npx tsx --env-file=.env scripts/apply-tasks-migration.ts</code>) to initialize the tasks table.
            </p>
          </div>
        </div>
      )}

      {errorMsg && !migrationPending && (
        <div className="border border-red/40 bg-red/10 p-4 text-sm text-red">
          {errorMsg}
        </div>
      )}

      {/* Summary Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="border border-white/10 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Active Inbox
            </span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-white tabular-nums">
            <LoadingCountUp value={summary.activeCount} loading={loading} />
          </p>
        </div>

        <div className="border border-white/10 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Awaiting Verification
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums">
            <LoadingCountUp value={summary.pendingVerificationCount} loading={loading} />
          </p>
        </div>

        <div className="border border-white/10 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Verified Done
            </span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-300 tabular-nums">
            <LoadingCountUp value={summary.verifiedCount} loading={loading} />
          </p>
        </div>

        <div className="border border-amber-500/30 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
              My Points
            </span>
            <Trophy className="w-4 h-4 text-amber-400" />
          </div>
          <div className="mt-2 flex items-baseline justify-between gap-2">
            <p className="text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums">
              <LoadingCountUp value={summary.totalPoints} loading={loading} />
              <span className="text-xs font-normal text-amber-400/70 ml-1">pts</span>
            </p>
            {summary.rank !== null && (
              <span className="text-xs text-gray-400 tabular-nums">
                Rank #{summary.rank}/{summary.totalMembers}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Staff Login without linked member account */}
      {isStaffWithoutMemberAccount ? (
        <div className="border border-white/15 bg-black p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-base font-bold text-white uppercase tracking-wider">
              Staff Account Notice
            </h2>
            <p className="mt-1 text-sm text-gray-400">
              This login has no linked member profile, so personal tasks are not received here. Use Assign & Verify to create tasks for team members and verify their work.
            </p>
          </div>
          <Link
            href="/dashboard/tasks/assign"
            className="inline-flex items-center gap-2 shrink-0 bg-red hover:bg-red/80 text-white px-4 py-2.5 text-xs font-bold uppercase tracking-wider transition-colors"
          >
            Go to Assign & Verify
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      ) : (
        /* MS Teams-style Split Inbox */
        <section className="border border-white/10 bg-black">
          {/* Toolbar: Tabs + Search + Priority */}
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 p-4">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  ["active", "Active Inbox", summary.activeCount],
                  ["pending_verification", "Pending Verification", summary.pendingVerificationCount],
                  ["verified", "Completed", summary.verifiedCount],
                  ["all", "All", tasks.length],
                ] as const
              ).map(([key, label, count]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => setTab(key)}
                  className={`inline-flex items-center gap-2 px-3 py-1.5 text-xs font-bold uppercase tracking-wider border transition-colors ${
                    tab === key
                      ? "border-red bg-red/15 text-white"
                      : "border-white/10 bg-black text-gray-400 hover:text-white hover:border-white/25"
                  }`}
                >
                  <span>{label}</span>
                  <span className="text-[10px] text-gray-400 tabular-nums">({count})</span>
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <label className="relative min-w-[200px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                <input
                  type="search"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search task or lead..."
                  className="w-full border border-white/15 bg-black/60 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                />
              </label>

              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value as "all" | TaskPriority)}
                aria-label="Filter tasks by priority"
                className="border border-white/15 bg-black py-1.5 px-3 text-xs text-white focus:border-red focus:outline-none"
              >
                <option value="all">All priorities</option>
                <option value="urgent">Urgent</option>
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
          </div>

          {loading ? (
            <TaskSplitWorkspaceSkeleton />
          ) : filteredTasks.length === 0 ? (
            <div className="p-10 text-center">
              <Inbox className="w-10 h-10 text-gray-600 mx-auto mb-3" />
              <p className="text-sm font-bold text-white uppercase tracking-wider">
                {tab === "active"
                  ? "No active tasks in your inbox"
                  : tab === "pending_verification"
                    ? "No tasks awaiting verification"
                    : tab === "verified"
                      ? "No verified completed tasks yet"
                      : "No tasks assigned yet"}
              </p>
              <p className="text-xs text-gray-500 mt-1">
                Tasks assigned by your team leads appear here automatically.
              </p>
            </div>
          ) : (
            <div className="grid lg:grid-cols-12">
              {/* Left Column: MS Teams Inbox List */}
              <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 divide-y divide-white/10 max-h-[680px] overflow-y-auto">
                {filteredTasks.map((task) => {
                  const isSelected = selectedTask?.id === task.id;
                  const overdue = isTaskOverdue(task.due_at, task.status);
                  const priorityMeta = PRIORITY_META[task.priority];

                  return (
                    <button
                      key={task.id}
                      type="button"
                      onClick={() => setSelectedId(task.id)}
                      className={`relative w-full text-left p-4 transition-colors ${
                        isSelected
                          ? "bg-red/[0.08]"
                          : "hover:bg-white/[0.03]"
                      }`}
                    >
                      {/* Priority left edge bar */}
                      <span
                        className={`absolute left-0 top-0 bottom-0 w-1 ${
                          isSelected ? "bg-red" : priorityMeta.barClass
                        }`}
                      />

                      <div className="pl-2 space-y-2">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-white leading-snug break-words">
                            {task.title}
                          </h3>
                          <span
                            className={`shrink-0 border px-2 py-0.5 text-[11px] font-bold tabular-nums ${
                              task.status === "verified"
                                ? "border-emerald-500/40 bg-emerald-500/15 text-emerald-300"
                                : "border-amber-500/35 bg-amber-500/10 text-amber-300"
                            }`}
                          >
                            +{task.points} PTS
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-1.5">
                          <TaskStatusBadge status={task.status} />
                          <TaskPriorityBadge priority={task.priority} />
                          {overdue && (
                            <span className="border border-red/50 bg-red/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red">
                              Overdue
                            </span>
                          )}
                        </div>

                        {/* Progress bar */}
                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-gray-400">
                            <span>Assigned by {task.created_by_name}</span>
                            <span className="tabular-nums font-bold text-gray-300">
                              {task.progress_percent}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full bg-white/10">
                            <div
                              className={`h-full transition-all ${
                                task.status === "verified"
                                  ? "bg-emerald-400"
                                  : task.status === "pending_verification"
                                    ? "bg-amber-400"
                                    : "bg-red"
                              }`}
                              style={{ width: `${task.progress_percent}%` }}
                            />
                          </div>
                        </div>

                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span>Due: {formatTaskDate(task.due_at)}</span>
                          {task.status === "in_progress" && (
                            <span
                              className={
                                task.has_unverified_update
                                  ? "text-amber-300"
                                  : "text-emerald-400"
                              }
                            >
                              {task.has_unverified_update
                                ? "Update awaiting lead review"
                                : "Progress checked by lead"}
                            </span>
                          )}
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Right Column: Selected Task Detail & Actions */}
              {selectedTask && (
                <div className="lg:col-span-7 p-5 sm:p-6 space-y-6">
                  {/* Task Header */}
                  <div className="border-b border-white/10 pb-4 space-y-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-2 min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <TaskStatusBadge status={selectedTask.status} />
                          <TaskPriorityBadge priority={selectedTask.priority} />
                          {isTaskOverdue(selectedTask.due_at, selectedTask.status) && (
                            <span className="border border-red/50 bg-red/20 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red">
                              Overdue
                            </span>
                          )}
                        </div>
                        <h2 className="text-xl sm:text-2xl font-bold text-white break-words">
                          {selectedTask.title}
                        </h2>
                      </div>

                      <div className="border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-right shrink-0">
                        <span className="block text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
                          Reward
                        </span>
                        <span className="text-lg font-bold text-amber-300 tabular-nums">
                          +{selectedTask.points} PTS
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-400">
                      <span className="inline-flex items-center gap-1.5">
                        <UserCheck className="w-3.5 h-3.5 text-gray-500" />
                        Assigned by <strong className="text-white">{selectedTask.created_by_name}</strong>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <CalendarClock className="w-3.5 h-3.5 text-gray-500" />
                        Due: <strong className="text-white">{formatTaskDateTime(selectedTask.due_at) || "No deadline"}</strong>
                      </span>
                    </div>

                    {selectedTask.description && (
                      <div className="border border-white/10 bg-white/[0.02] p-3.5 text-sm text-gray-300 whitespace-pre-wrap break-words leading-relaxed">
                        {selectedTask.description}
                      </div>
                    )}

                    {/* Progress indicator */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="uppercase tracking-wider text-gray-400 font-bold">
                          Current Progress
                        </span>
                        <span className="text-white font-bold tabular-nums">
                          {selectedTask.progress_percent}%
                        </span>
                      </div>
                      <div className="h-2 w-full bg-white/10">
                        <div
                          className={`h-full transition-all ${
                            selectedTask.status === "verified"
                              ? "bg-emerald-400"
                              : selectedTask.status === "pending_verification"
                                ? "bg-amber-400"
                                : "bg-red"
                          }`}
                          style={{ width: `${selectedTask.progress_percent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Lead Feedback / Verification Banners */}
                  {selectedTask.status === "changes_requested" && selectedTask.review_note && (
                    <div className="border border-red/50 bg-red/10 p-4 space-y-1">
                      <p className="text-xs font-bold uppercase tracking-wider text-red">
                        Changes Requested by {selectedTask.created_by_name}
                      </p>
                      <p className="text-sm text-white whitespace-pre-wrap">
                        {selectedTask.review_note}
                      </p>
                    </div>
                  )}

                  {selectedTask.status === "pending_verification" && (
                    <div className="border border-amber-500/40 bg-amber-500/10 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-amber-300 text-xs font-bold uppercase tracking-wider">
                        <ShieldCheck className="w-4 h-4" />
                        Marked as Done · Awaiting Lead Verification
                      </div>
                      <p className="text-xs text-amber-100/80">
                        Submitted {formatTaskDateTime(selectedTask.submitted_at)}. Once{" "}
                        <strong className="text-white">{selectedTask.created_by_name}</strong> verifies
                        your submission, <strong className="text-amber-300">+{selectedTask.points} pts</strong> will
                        be credited to your leaderboard score.
                      </p>
                    </div>
                  )}

                  {selectedTask.status === "verified" && (
                    <div className="border border-emerald-500/45 bg-emerald-500/10 p-4 space-y-1.5">
                      <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                        <CheckCircle2 className="w-4 h-4" />
                        Verified · +{selectedTask.points} Points Credited
                      </div>
                      <p className="text-xs text-emerald-100/80">
                        Verified by <strong className="text-white">{selectedTask.verified_by_name}</strong> on{" "}
                        {formatTaskDateTime(selectedTask.verified_at)}.
                      </p>
                      {selectedTask.review_note && (
                        <p className="text-xs text-white pt-1 border-t border-emerald-500/20">
                          Lead note: {selectedTask.review_note}
                        </p>
                      )}
                    </div>
                  )}

                  {selectedTask.proof_url && (
                    <div className="flex items-center justify-between gap-2 border border-white/10 bg-white/[0.02] px-3 py-2 text-xs">
                      <span className="text-gray-400">Attached link:</span>
                      <a
                        href={selectedTask.proof_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-sky-400 hover:underline truncate"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        {selectedTask.proof_url}
                      </a>
                    </div>
                  )}

                  {/* Active Member Action Forms (when not verified & not pending verification) */}
                  {selectedTask.status !== "verified" &&
                    selectedTask.status !== "pending_verification" && (
                      <div className="grid gap-4 md:grid-cols-2">
                        {/* Form 1: Post Progress Update while in process */}
                        <form
                          onSubmit={handleUpdateProgress}
                          className="border border-white/15 bg-white/[0.02] p-4 space-y-3"
                        >
                          <div className="flex items-center justify-between">
                            <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                              Update Progress
                            </h3>
                            <span className="text-xs font-bold text-sky-300 tabular-nums">
                              {progressPercent}%
                            </span>
                          </div>

                          <div className="space-y-2">
                            <input
                              type="range"
                              min={0}
                              max={99}
                              step={5}
                              value={progressPercent}
                              onChange={(e) => setProgressPercent(Number(e.target.value))}
                              className="w-full accent-red cursor-pointer"
                            />
                            <div className="flex gap-1.5">
                              {[25, 50, 75, 90].map((pct) => (
                                <button
                                  key={pct}
                                  type="button"
                                  onClick={() => setProgressPercent(pct)}
                                  className={`flex-1 border py-1 text-[11px] font-bold tabular-nums transition-colors ${
                                    progressPercent === pct
                                      ? "border-red bg-red/20 text-white"
                                      : "border-white/10 bg-black text-gray-400 hover:text-white"
                                  }`}
                                >
                                  {pct}%
                                </button>
                              ))}
                            </div>
                          </div>

                          <textarea
                            rows={2}
                            value={progressNote}
                            onChange={(e) => setProgressNote(e.target.value)}
                            placeholder="What have you completed so far?"
                            className="w-full border border-white/15 bg-black p-2.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                          />

                          <input
                            type="url"
                            value={progressProofUrl}
                            onChange={(e) => setProgressProofUrl(e.target.value)}
                            placeholder="Work link / PR / Drive URL (optional)"
                            className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                          />

                          <button
                            type="submit"
                            disabled={submittingAction !== null}
                            className="w-full inline-flex items-center justify-center gap-2 border border-white/25 bg-white/10 hover:bg-white/20 text-white py-2 px-3 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <Send className="w-3.5 h-3.5" />
                            {submittingAction === "progress" ? "Saving..." : "Post Progress Update"}
                          </button>
                        </form>

                        {/* Form 2: Mark Task as Done */}
                        <div className="border border-red/35 bg-red/[0.04] p-4 flex flex-col justify-between space-y-3">
                          <div className="space-y-3">
                            <div>
                              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                                Complete & Submit
                              </h3>
                              <p className="text-[11px] text-gray-400 mt-1">
                                Points (+{selectedTask.points} pts) are awarded once {selectedTask.created_by_name} verifies completion.
                              </p>
                            </div>

                            <textarea
                              rows={2}
                              value={doneNote}
                              onChange={(e) => setDoneNote(e.target.value)}
                              placeholder="Completion summary (optional)"
                              className="w-full border border-white/15 bg-black p-2.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                            />

                            <input
                              type="url"
                              value={doneProofUrl}
                              onChange={(e) => setDoneProofUrl(e.target.value)}
                              placeholder="Final deliverable / proof URL (optional)"
                              className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                            />
                          </div>

                          <button
                            type="button"
                            onClick={handleMarkDone}
                            disabled={submittingAction !== null}
                            className="w-full inline-flex items-center justify-center gap-2 bg-red hover:bg-red/80 text-white py-2.5 px-3 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <CheckCheck className="w-4 h-4" />
                            {submittingAction === "done" ? "Submitting..." : "Mark as Done"}
                          </button>
                        </div>
                      </div>
                    )}

                  {/* Activity / Updates Thread */}
                  <div className="space-y-2.5 pt-2 border-t border-white/10">
                    <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400">
                      Activity & Verification History
                    </h3>
                    <TaskActivityTimeline events={selectedTask.events || []} />
                  </div>
                </div>
              )}
            </div>
          )}
        </section>
      )}

      {/* Points Leaderboard at the bottom of the Task Page */}
      <TaskLeaderboard
        entries={leaderboard}
        currentMemberId={actor?.memberId ?? null}
        loading={loading}
      />
    </div>
  );
}
