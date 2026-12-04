"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Plus,
  Search,
  ShieldCheck,
  CheckCircle2,
  RotateCcw,
  Trash2,
  Pencil,
  Users,
  Clock,
  Trophy,
  AlertTriangle,
  ExternalLink,
  X,
  Check,
} from "lucide-react";
import {
  DashboardAssignVerifySkeleton,
  TaskAssignFormSkeleton,
  TaskSplitWorkspaceSkeleton,
} from "@/components/ui/RoboconSkeleton";
import { LoadingCountUp } from "@/components/ui/CountUp";
import { canAssignTasks, isTaskOverdue } from "@/lib/tasks";
import type { SessionRole } from "@/lib/session";
import type {
  LeaderboardEntry,
  TaskActor,
  TaskMemberOption,
  TaskPriority,
  TeamTask,
} from "@/lib/tasks";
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

type LeadTab = "needs_review" | "active" | "verified" | "all";

const POINT_PRESETS = [10, 25, 50, 100, 250];

export default function AssignTasksPage() {
  const router = useRouter();
  const [ready, setReady] = useState(false);
  const [role, setRole] = useState<SessionRole | null>(null);

  useEffect(() => {
    fetch("/api/admin/me")
      .then((res) => res.json())
      .then((data) => {
        if (!data.success || !canAssignTasks({ role: data.role, name: data.name })) {
          router.replace("/dashboard/tasks");
        } else {
          setRole(data.role as SessionRole);
          setReady(true);
        }
      })
      .catch(() => router.replace("/dashboard/tasks"));
  }, [router]);

  const [actor, setActor] = useState<TaskActor | null>(null);
  const [tasks, setTasks] = useState<TeamTask[]>([]);
  const [members, setMembers] = useState<TaskMemberOption[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [migrationPending, setMigrationPending] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  // Create form state
  const [showCreateForm, setShowCreateForm] = useState(true);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [points, setPoints] = useState<number>(25);
  const [dueAt, setDueAt] = useState("");
  const [selectedAssigneeIds, setSelectedAssigneeIds] = useState<string[]>([]);
  const [memberSearch, setMemberSearch] = useState("");
  const [memberDomainFilter, setMemberDomainFilter] = useState("all");
  const [creating, setCreating] = useState(false);

  // Tracking & verification state
  const [tab, setTab] = useState<LeadTab>("needs_review");
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState("");
  const [acting, setActing] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  // Edit task inline state
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editPriority, setEditPriority] = useState<TaskPriority>("medium");
  const [editPoints, setEditPoints] = useState<number>(25);
  const [editDueAt, setEditDueAt] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/admin/tasks", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === "MIGRATION_PENDING") {
          setMigrationPending(true);
        }
        setErrorMsg(data.error || "Could not load lead tasks.");
        return;
      }
      setMigrationPending(Boolean(data.migrationPending));
      setActor(data.actor);
      setTasks(data.tasks || []);
      setMembers(data.members || []);
      setLeaderboard(data.leaderboard || []);
    } catch {
      setErrorMsg("Network error loading tasks.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (ready) void loadData();
  }, [ready, loadData]);

  const domains = useMemo(
    () => Array.from(new Set(members.map((m) => m.domain).filter(Boolean))).sort(),
    [members]
  );

  const filteredMembers = useMemo(() => {
    const q = memberSearch.trim().toLowerCase();
    return members.filter((m) => {
      if (memberDomainFilter !== "all" && m.domain !== memberDomainFilter) return false;
      if (q && !m.name.toLowerCase().includes(q) && !m.domain.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [members, memberSearch, memberDomainFilter]);

  const needsReviewCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === "pending_verification" ||
          (t.status === "in_progress" && t.has_unverified_update)
      ).length,
    [tasks]
  );

  const activeCount = useMemo(
    () =>
      tasks.filter(
        (t) =>
          t.status === "assigned" ||
          t.status === "in_progress" ||
          t.status === "changes_requested"
      ).length,
    [tasks]
  );

  const verifiedTasks = useMemo(
    () => tasks.filter((t) => t.status === "verified"),
    [tasks]
  );

  const totalPointsAwarded = useMemo(
    () => verifiedTasks.reduce((sum, t) => sum + t.points, 0),
    [verifiedTasks]
  );

  const filteredTasks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((task) => {
      const needsReview =
        task.status === "pending_verification" ||
        (task.status === "in_progress" && task.has_unverified_update);

      if (tab === "needs_review" && !needsReview) return false;
      if (
        tab === "active" &&
        task.status !== "assigned" &&
        task.status !== "in_progress" &&
        task.status !== "changes_requested"
      ) {
        return false;
      }
      if (tab === "verified" && task.status !== "verified") return false;
      if (domainFilter !== "all" && task.assignee_domain !== domainFilter) return false;
      if (
        q &&
        !task.title.toLowerCase().includes(q) &&
        !task.assignee_name.toLowerCase().includes(q) &&
        !task.assignee_domain.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [tasks, tab, domainFilter, search]);

  const selectedTask = useMemo(() => {
    if (filteredTasks.length === 0) return null;
    return filteredTasks.find((t) => t.id === selectedId) ?? filteredTasks[0];
  }, [filteredTasks, selectedId]);

  useEffect(() => {
    if (!selectedTask) return;
    setReviewNote("");
    setEditing(false);
    setConfirmDeleteId(null);
    setEditTitle(selectedTask.title);
    setEditDesc(selectedTask.description);
    setEditPriority(selectedTask.priority);
    setEditPoints(selectedTask.points);
    setEditDueAt(
      selectedTask.due_at
        ? new Date(selectedTask.due_at).toISOString().slice(0, 16)
        : ""
    );
  }, [selectedTask?.id]);

  const toggleAssignee = (id: string) => {
    setSelectedAssigneeIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const allFilteredSelected =
    filteredMembers.length > 0 &&
    filteredMembers.every((m) => selectedAssigneeIds.includes(m.id));

  const toggleSelectAllFiltered = () => {
    const visibleIds = filteredMembers.map((m) => m.id);
    if (allFilteredSelected) {
      const visibleSet = new Set(visibleIds);
      setSelectedAssigneeIds((prev) => prev.filter((id) => !visibleSet.has(id)));
    } else {
      setSelectedAssigneeIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleCreateTask = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Task title is required.");
      return;
    }
    if (selectedAssigneeIds.length === 0) {
      toast.error("Select at least one team member to assign.");
      return;
    }
    if (!Number.isInteger(points) || points < 1 || points > 10000) {
      toast.error("Points must be a whole number between 1 and 10,000.");
      return;
    }

    setCreating(true);
    try {
      const res = await fetch("/api/admin/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          description: description.trim(),
          priority,
          points,
          dueAt: dueAt ? new Date(dueAt).toISOString() : null,
          assigneeIds: selectedAssigneeIds,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not assign task.");
        return;
      }

      const count = (data.tasks || []).length;
      toast.success(`Assigned task (${points} pts) to ${count} ${count === 1 ? "member" : "members"}.`);
      setTitle("");
      setDescription("");
      setPriority("medium");
      setPoints(25);
      setDueAt("");
      setSelectedAssigneeIds([]);
      setTab("active");
      void loadData();
    } catch {
      toast.error("Network error assigning task.");
    } finally {
      setCreating(false);
    }
  };

  const runLeadAction = async (
    action: "verify_update" | "verify_done" | "request_changes"
  ) => {
    if (!selectedTask) return;
    if (action === "request_changes" && !reviewNote.trim()) {
      toast.error("Add a note explaining what changes are required.");
      return;
    }

    setActing(action);
    try {
      const res = await fetch(`/api/admin/tasks/${selectedTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          note: reviewNote.trim(),
          version: selectedTask.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not process verification.");
        return;
      }

      if (action === "verify_done") {
        toast.success(`Verified! +${selectedTask.points} pts credited to ${selectedTask.assignee_name}.`);
      } else if (action === "verify_update") {
        toast.success("Progress update verified.");
      } else {
        toast.success("Feedback sent — member asked to update.");
      }
      setReviewNote("");
      void loadData();
    } catch {
      toast.error("Network error updating task.");
    } finally {
      setActing(null);
    }
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTask) return;
    if (!editTitle.trim()) {
      toast.error("Task title is required.");
      return;
    }

    setActing("edit");
    try {
      const res = await fetch(`/api/admin/tasks/${selectedTask.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "edit",
          title: editTitle.trim(),
          description: editDesc.trim(),
          priority: editPriority,
          points: editPoints,
          dueAt: editDueAt ? new Date(editDueAt).toISOString() : null,
          version: selectedTask.version,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not update task.");
        return;
      }
      toast.success("Task updated.");
      setEditing(false);
      void loadData();
    } catch {
      toast.error("Network error saving edits.");
    } finally {
      setActing(null);
    }
  };

  const handleDeleteTask = async (id: string) => {
    setActing("delete");
    try {
      const res = await fetch(`/api/admin/tasks/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not delete task.");
        return;
      }
      toast.success("Task removed.");
      setConfirmDeleteId(null);
      setSelectedId(null);
      void loadData();
    } catch {
      toast.error("Network error deleting task.");
    } finally {
      setActing(null);
    }
  };

  if (!ready) return <DashboardAssignVerifySkeleton />;

  return (
    <div className="space-y-6">
      <TasksNav
        role={role}
        canAssign={actor?.canAssign ?? true}
        reviewCount={needsReviewCount}
        onRefresh={() => void loadData()}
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
              Assigned by Me
            </span>
            <Users className="w-4 h-4 text-gray-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-white tabular-nums">
            <LoadingCountUp value={tasks.length} loading={loading} />
          </p>
        </div>

        <div className="border border-amber-500/35 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-amber-300/80">
              Needs Verification
            </span>
            <ShieldCheck className="w-4 h-4 text-amber-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-amber-300 tabular-nums">
            <LoadingCountUp value={needsReviewCount} loading={loading} />
          </p>
        </div>

        <div className="border border-white/10 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-gray-500">
              Active Tasks
            </span>
            <Clock className="w-4 h-4 text-sky-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-sky-300 tabular-nums">
            <LoadingCountUp value={activeCount} loading={loading} />
          </p>
        </div>

        <div className="border border-emerald-500/30 bg-black p-4">
          <div className="flex items-center justify-between">
            <span className="text-[10px] font-bold uppercase tracking-widest text-emerald-300/80">
              Points Awarded
            </span>
            <Trophy className="w-4 h-4 text-emerald-400" />
          </div>
          <p className="mt-2 text-2xl sm:text-3xl font-bold text-emerald-300 tabular-nums">
            <LoadingCountUp value={totalPointsAwarded} loading={loading} />
            <span className="text-xs font-normal text-emerald-400/70 ml-1">pts</span>
          </p>
        </div>
      </div>

      {/* Section 1: Create & Assign Task */}
      <section className="border border-white/15 bg-black">
        <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
          <div className="flex items-center gap-2.5">
            <Plus className="w-4 h-4 text-red" />
            <h2 className="text-sm font-bold uppercase tracking-widest text-white">
              Create & Assign Task
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setShowCreateForm((prev) => !prev)}
            className="border border-white/15 px-3 py-1 text-xs font-bold uppercase tracking-wider text-gray-300 hover:border-white/35 hover:text-white transition-colors"
          >
            {showCreateForm ? "Hide Form" : "New Task"}
          </button>
        </div>

        {showCreateForm &&
          (loading ? (
            <TaskAssignFormSkeleton />
          ) : (
            <form onSubmit={handleCreateTask} className="p-5 sm:p-6 grid gap-6 lg:grid-cols-12">
            {/* Left: Task Details */}
            <div className="lg:col-span-6 space-y-4">
              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Task Title *
                </label>
                <input
                  type="text"
                  required
                  maxLength={160}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g., Fabricate gripper mounting plate in CAD"
                  className="w-full border border-white/15 bg-neutral-950 px-3 py-2 text-sm text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                  Instructions / Deliverables
                </label>
                <textarea
                  rows={4}
                  maxLength={4000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Specify requirements, tolerances, or expected proof link..."
                  className="w-full border border-white/15 bg-neutral-950 p-3 text-sm text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Priority
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TaskPriority)}
                    className="w-full border border-white/15 bg-neutral-950 px-3 py-2 text-xs font-bold text-white focus:border-red focus:outline-none"
                  >
                    <option value="low">Low</option>
                    <option value="medium">Medium</option>
                    <option value="high">High</option>
                    <option value="urgent">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Points Reward *
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    required
                    value={points}
                    onChange={(e) => setPoints(Math.max(1, Number(e.target.value) || 0))}
                    className="w-full border border-amber-500/40 bg-neutral-950 px-3 py-2 text-xs font-bold text-amber-300 tabular-nums focus:border-red focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-[11px] font-bold uppercase tracking-wider text-gray-400 mb-1.5">
                    Due Date (Optional)
                  </label>
                  <input
                    type="datetime-local"
                    value={dueAt}
                    onChange={(e) => setDueAt(e.target.value)}
                    className="w-full border border-white/15 bg-neutral-950 px-3 py-2 text-xs text-white focus:border-red focus:outline-none"
                  />
                </div>
              </div>

              {/* Quick point presets */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] uppercase tracking-wider text-gray-500 mr-1">
                  Quick points:
                </span>
                {POINT_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setPoints(preset)}
                    className={`border px-2.5 py-1 text-[11px] font-bold tabular-nums transition-colors ${
                      points === preset
                        ? "border-amber-400 bg-amber-500/20 text-amber-200"
                        : "border-white/15 bg-black text-gray-400 hover:text-white"
                    }`}
                  >
                    {preset} pts
                  </button>
                ))}
              </div>
            </div>

            {/* Right: Assignee Picker */}
            <div className="lg:col-span-6 flex flex-col justify-between space-y-3">
              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                    Assign To * ({selectedAssigneeIds.length} selected)
                  </label>
                  <div className="flex items-center gap-3 text-[11px]">
                    {filteredMembers.length > 0 && (
                      <button
                        type="button"
                        onClick={toggleSelectAllFiltered}
                        className="text-sky-400 hover:underline font-bold"
                      >
                        {allFilteredSelected
                          ? memberDomainFilter === "all"
                            ? "Deselect all"
                            : `Deselect all (${memberDomainFilter})`
                          : memberDomainFilter === "all"
                            ? "Select all"
                            : `Select all (${memberDomainFilter})`}
                      </button>
                    )}
                    {selectedAssigneeIds.length > 0 && (
                      <button
                        type="button"
                        onClick={() => setSelectedAssigneeIds([])}
                        className="text-gray-400 hover:text-white"
                      >
                        Clear
                      </button>
                    )}
                  </div>
                </div>

                {/* Quick domain pills for one-click domain filtering & Select All */}
                {domains.length > 0 && (
                  <div className="flex flex-wrap items-center gap-1.5">
                    {["all", ...domains].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => setMemberDomainFilter(d)}
                        className={`border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider transition-colors ${
                          memberDomainFilter === d
                            ? "border-red bg-red/20 text-white"
                            : "border-white/10 bg-black text-gray-400 hover:text-white hover:border-white/25"
                        }`}
                      >
                        {d === "all" ? "All Domains" : d}
                      </button>
                    ))}
                  </div>
                )}

                <div className="flex flex-col sm:flex-row gap-2">
                  <label className="relative flex-1">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
                    <input
                      type="search"
                      value={memberSearch}
                      onChange={(e) => setMemberSearch(e.target.value)}
                      placeholder="Filter members..."
                      className="w-full border border-white/15 bg-neutral-950 py-1.5 pl-8 pr-2.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                    />
                  </label>
                  <select
                    value={memberDomainFilter}
                    onChange={(e) => setMemberDomainFilter(e.target.value)}
                    aria-label="Filter assignees by domain"
                    className="border border-white/15 bg-neutral-950 px-2.5 py-1.5 text-xs text-white focus:border-red focus:outline-none"
                  >
                    <option value="all">All domains</option>
                    {domains.map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="border border-white/15 bg-neutral-950 max-h-52 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 p-2">
                  {filteredMembers.length === 0 ? (
                    <p className="col-span-full py-6 text-center text-xs text-gray-500">
                      No approved members match this filter.
                    </p>
                  ) : (
                    filteredMembers.map((member) => {
                      const checked = selectedAssigneeIds.includes(member.id);
                      return (
                        <button
                          key={member.id}
                          type="button"
                          onClick={() => toggleAssignee(member.id)}
                          className={`flex items-center justify-between gap-2 border px-2.5 py-2 text-left text-xs transition-colors ${
                            checked
                              ? "border-red bg-red/15 text-white"
                              : "border-white/10 bg-black text-gray-300 hover:border-white/25"
                          }`}
                        >
                          <div className="min-w-0">
                            <p className="font-bold truncate">{member.name}</p>
                            <p className="text-[10px] text-gray-400 uppercase tracking-wider">
                              {member.domain} · {member.role}
                            </p>
                          </div>
                          <span
                            className={`w-4 h-4 shrink-0 border flex items-center justify-center ${
                              checked ? "border-red bg-red text-white" : "border-white/25"
                            }`}
                          >
                            {checked && <Check className="w-3 h-3" />}
                          </span>
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              <button
                type="submit"
                disabled={creating}
                className="w-full inline-flex items-center justify-center gap-2 bg-red hover:bg-red/80 text-white py-3 px-4 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
              >
                <Plus className="w-4 h-4" />
                {creating
                  ? "Assigning..."
                  : selectedAssigneeIds.length > 1
                    ? `Assign Task to ${selectedAssigneeIds.length} Members (+${points} pts each)`
                    : `Assign Task (+${points} pts)`}
              </button>
            </div>
          </form>
          ))}
      </section>

      {/* Section 2: Verification & Tracking Queue */}
      <section className="border border-white/10 bg-black">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-white/10 p-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                ["needs_review", "Needs Verification", needsReviewCount],
                ["active", "In Progress", activeCount],
                ["verified", "Verified", verifiedTasks.length],
                ["all", "All Assigned", tasks.length],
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
                placeholder="Search assignee or task..."
                className="w-full border border-white/15 bg-black/60 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
              />
            </label>
            <select
              value={domainFilter}
              onChange={(e) => setDomainFilter(e.target.value)}
              aria-label="Filter tasks by assignee domain"
              className="border border-white/15 bg-black py-1.5 px-3 text-xs text-white focus:border-red focus:outline-none"
            >
              <option value="all">All domains</option>
              {domains.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        {loading ? (
          <TaskSplitWorkspaceSkeleton />
        ) : filteredTasks.length === 0 ? (
          <div className="p-10 text-center">
            <ShieldCheck className="w-10 h-10 text-gray-600 mx-auto mb-3" />
            <p className="text-sm font-bold text-white uppercase tracking-wider">
              {tab === "needs_review"
                ? "Nothing waiting for verification"
                : "No tasks in this view"}
            </p>
            <p className="text-xs text-gray-500 mt-1">
              When members post progress updates or mark tasks done, they appear here for verification.
            </p>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12">
            {/* Left Column: Assigned Tasks List */}
            <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 divide-y divide-white/10 max-h-[680px] overflow-y-auto">
              {filteredTasks.map((task) => {
                const isSelected = selectedTask?.id === task.id;
                const priorityMeta = PRIORITY_META[task.priority];
                const overdue = isTaskOverdue(task.due_at, task.status);

                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => setSelectedId(task.id)}
                    className={`relative w-full text-left p-4 transition-colors ${
                      isSelected ? "bg-red/[0.08]" : "hover:bg-white/[0.03]"
                    }`}
                  >
                    <span
                      className={`absolute left-0 top-0 bottom-0 w-1 ${
                        isSelected ? "bg-red" : priorityMeta.barClass
                      }`}
                    />

                    <div className="pl-2 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-bold uppercase tracking-wider text-gray-400">
                            {task.assignee_name} · {task.assignee_domain}
                          </p>
                          <h3 className="text-sm font-bold text-white leading-snug break-words mt-0.5">
                            {task.title}
                          </h3>
                        </div>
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
                        {task.status === "in_progress" && task.has_unverified_update && (
                          <span className="border border-amber-500/40 bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                            New Update
                          </span>
                        )}
                        {overdue && (
                          <span className="border border-red/50 bg-red/20 px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-red">
                            Overdue
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between text-[11px] text-gray-500">
                          <span>Due: {formatTaskDate(task.due_at)}</span>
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
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Right Column: Lead Review, Verify, Edit & Timeline */}
            {selectedTask && (
              <div className="lg:col-span-7 p-5 sm:p-6 space-y-6">
                {/* Task Header */}
                <div className="border-b border-white/10 pb-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <TaskStatusBadge status={selectedTask.status} />
                        <TaskPriorityBadge priority={selectedTask.priority} />
                        {selectedTask.status === "in_progress" &&
                          selectedTask.has_unverified_update && (
                            <span className="border border-amber-500/40 bg-amber-500/15 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-amber-300">
                              Unverified Progress Update
                            </span>
                          )}
                      </div>
                      <h2 className="text-xl font-bold text-white break-words">
                        {selectedTask.title}
                      </h2>
                      <p className="text-xs text-gray-400">
                        Assignee: <strong className="text-white">{selectedTask.assignee_name}</strong> ({selectedTask.assignee_domain}) · Due:{" "}
                        <strong className="text-white">
                          {formatTaskDateTime(selectedTask.due_at) || "No deadline"}
                        </strong>
                      </p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="border border-amber-500/40 bg-amber-500/10 px-3 py-1.5 text-right">
                        <span className="block text-[9px] font-bold uppercase tracking-widest text-amber-300/80">
                          Points
                        </span>
                        <span className="text-base font-bold text-amber-300 tabular-nums">
                          +{selectedTask.points} PTS
                        </span>
                      </div>

                      {selectedTask.status !== "verified" && (
                        <>
                          <button
                            type="button"
                            onClick={() => setEditing((prev) => !prev)}
                            title="Edit task"
                            className="border border-white/15 bg-black p-2.5 text-gray-300 hover:border-white/35 hover:text-white transition-colors"
                          >
                            {editing ? <X className="w-4 h-4" /> : <Pencil className="w-4 h-4" />}
                          </button>
                          {confirmDeleteId === selectedTask.id ? (
                            <button
                              type="button"
                              onClick={() => void handleDeleteTask(selectedTask.id)}
                              disabled={acting === "delete"}
                              className="border border-red bg-red px-2.5 py-2 text-[11px] font-bold uppercase text-white"
                            >
                              {acting === "delete" ? "..." : "Confirm Delete"}
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(selectedTask.id)}
                              title="Delete task"
                              className="border border-white/15 bg-black p-2.5 text-gray-400 hover:border-red hover:text-red transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </>
                      )}
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {editing && selectedTask.status !== "verified" ? (
                    <form
                      onSubmit={handleSaveEdit}
                      className="border border-white/20 bg-neutral-950 p-4 space-y-3"
                    >
                      <div className="grid sm:grid-cols-2 gap-3">
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Title
                          </label>
                          <input
                            type="text"
                            required
                            value={editTitle}
                            onChange={(e) => setEditTitle(e.target.value)}
                            className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white focus:border-red focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Description
                          </label>
                          <textarea
                            rows={2}
                            value={editDesc}
                            onChange={(e) => setEditDesc(e.target.value)}
                            className="w-full border border-white/15 bg-black p-2.5 text-xs text-white focus:border-red focus:outline-none"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Priority
                          </label>
                          <select
                            value={editPriority}
                            onChange={(e) => setEditPriority(e.target.value as TaskPriority)}
                            className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white focus:border-red focus:outline-none"
                          >
                            <option value="low">Low</option>
                            <option value="medium">Medium</option>
                            <option value="high">High</option>
                            <option value="urgent">Urgent</option>
                          </select>
                        </div>
                        <div>
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Points
                          </label>
                          <input
                            type="number"
                            min={1}
                            max={10000}
                            value={editPoints}
                            onChange={(e) => setEditPoints(Math.max(1, Number(e.target.value) || 1))}
                            className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-amber-300 tabular-nums focus:border-red focus:outline-none"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block text-[10px] font-bold uppercase text-gray-400 mb-1">
                            Due Date
                          </label>
                          <input
                            type="datetime-local"
                            value={editDueAt}
                            onChange={(e) => setEditDueAt(e.target.value)}
                            className="w-full border border-white/15 bg-black px-2.5 py-1.5 text-xs text-white focus:border-red focus:outline-none"
                          />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setEditing(false)}
                          className="border border-white/15 px-3 py-1.5 text-xs text-gray-300"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          disabled={acting === "edit"}
                          className="bg-red px-3 py-1.5 text-xs font-bold uppercase text-white"
                        >
                          {acting === "edit" ? "Saving..." : "Save Changes"}
                        </button>
                      </div>
                    </form>
                  ) : (
                    selectedTask.description && (
                      <div className="border border-white/10 bg-white/[0.02] p-3 text-sm text-gray-300 whitespace-pre-wrap break-words">
                        {selectedTask.description}
                      </div>
                    )
                  )}

                  {/* Progress Summary */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <span className="uppercase tracking-wider text-gray-400 font-bold">
                        Member Progress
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
                    {selectedTask.progress_note && (
                      <p className="text-xs text-gray-300 pt-1">
                        Latest member note: <span className="text-white">{selectedTask.progress_note}</span>
                      </p>
                    )}
                    {selectedTask.proof_url && (
                      <a
                        href={selectedTask.proof_url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-sky-400 hover:underline break-all"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        {selectedTask.proof_url}
                      </a>
                    )}
                  </div>
                </div>

                {/* Lead Verification Box */}
                {selectedTask.status === "verified" ? (
                  <div className="border border-emerald-500/45 bg-emerald-500/10 p-4 space-y-1">
                    <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
                      <CheckCircle2 className="w-4 h-4" />
                      Verified · +{selectedTask.points} Points Awarded to {selectedTask.assignee_name}
                    </div>
                    <p className="text-xs text-emerald-100/80">
                      Verified on {formatTaskDateTime(selectedTask.verified_at)}.
                    </p>
                  </div>
                ) : (
                  <div className="border border-amber-500/35 bg-white/[0.02] p-4 space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-white flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-amber-400" />
                        Lead Verification & Review
                      </h3>
                      <span className="text-[11px] text-gray-400">
                        Only you ({selectedTask.created_by_name}) can verify
                      </span>
                    </div>

                    <textarea
                      rows={2}
                      value={reviewNote}
                      onChange={(e) => setReviewNote(e.target.value)}
                      placeholder="Optional verification feedback (required when requesting changes)..."
                      className="w-full border border-white/15 bg-black p-2.5 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
                    />

                    <div className="flex flex-wrap gap-2">
                      {selectedTask.status === "pending_verification" ? (
                        <>
                          <button
                            type="button"
                            onClick={() => void runLeadAction("verify_done")}
                            disabled={acting !== null}
                            className="flex-1 min-w-[180px] inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-4 h-4" />
                            {acting === "verify_done"
                              ? "Verifying..."
                              : `Verify & Award +${selectedTask.points} pts`}
                          </button>

                          <button
                            type="button"
                            onClick={() => void runLeadAction("request_changes")}
                            disabled={acting !== null}
                            className="inline-flex items-center justify-center gap-2 border border-red/50 bg-red/15 hover:bg-red/25 text-red py-2.5 px-4 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            {acting === "request_changes" ? "Sending..." : "Request Changes"}
                          </button>
                        </>
                      ) : (
                        <>
                          {selectedTask.has_unverified_update && (
                            <button
                              type="button"
                              onClick={() => void runLeadAction("verify_update")}
                              disabled={acting !== null}
                              className="inline-flex items-center justify-center gap-2 border border-sky-500/45 bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 py-2 px-3.5 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                            >
                              <ShieldCheck className="w-3.5 h-3.5" />
                              {acting === "verify_update"
                                ? "Verifying..."
                                : "Verify Progress Update"}
                            </button>
                          )}

                          <button
                            type="button"
                            onClick={() => void runLeadAction("verify_done")}
                            disabled={acting !== null}
                            className="inline-flex items-center justify-center gap-2 bg-emerald-600 hover:bg-emerald-500 text-white py-2 px-3.5 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            {acting === "verify_done"
                              ? "Verifying..."
                              : `Verify & Award +${selectedTask.points} pts`}
                          </button>

                          <button
                            type="button"
                            onClick={() => void runLeadAction("request_changes")}
                            disabled={acting !== null}
                            className="inline-flex items-center justify-center gap-2 border border-red/50 bg-red/15 hover:bg-red/25 text-red py-2 px-3.5 text-xs font-bold uppercase tracking-wider transition-colors disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            Request Changes
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}

                {/* Timeline */}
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

      {/* Points Leaderboard at the bottom */}
      <TaskLeaderboard
        entries={leaderboard}
        currentMemberId={actor?.memberId ?? null}
        loading={loading}
      />
    </div>
  );
}
