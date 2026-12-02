import "server-only";
import { NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { getSession, requireRole } from "@/lib/session";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Database } from "@/lib/supabase/types";
import {
  TaskError,
  canAssignTasks,
  type LeaderboardEntry,
  type TaskActor,
  type TaskMemberOption,
  type TeamTask,
} from "@/lib/tasks";

export async function taskActor(): Promise<TaskActor> {
  const session = await getSession();
  if (!requireRole(session, ["member", "lead", "admin"])) {
    throw new TaskError("Sign in to access Tasks.", 401);
  }
  if (!session.memberAccountId && session.role === "member") {
    throw new TaskError("Your member account is not linked.", 403);
  }

  let effectiveName = session.name || session.user;
  let effectiveRole = session.role;
  let effectiveDomain = session.domain ?? null;

  // Verify live member account name/role for linked accounts so allowlisted
  // task assigners (e.g. Daksh Kothari, Abhishek Kumar) are resolved authoritatively.
  if (session.memberAccountId) {
    const db = createSupabaseAdminClient();
    const { data: account } = await db
      .from("member_accounts")
      .select("name, domain, role")
      .eq("id", session.memberAccountId)
      .maybeSingle();
    if (account) {
      effectiveName = account.name || effectiveName;
      effectiveDomain = account.domain || effectiveDomain;
      if (account.role === "lead" || account.role === "admin" || account.role === "member") {
        effectiveRole = account.role;
      }
    }
  }

  return {
    key: session.memberAccountId ? `member:${session.memberAccountId}` : `staff:${session.user}`,
    role: effectiveRole,
    memberId: session.memberAccountId ?? null,
    name: effectiveName,
    domain: effectiveDomain,
    canAssign: canAssignTasks({ role: effectiveRole, name: effectiveName }),
  };
}

export async function requireLeadActor(): Promise<TaskActor> {
  const actor = await taskActor();
  if (!actor.canAssign) {
    throw new TaskError("Only team leads or authorized task assigners can assign or verify tasks.", 403);
  }
  return actor;
}

export function taskResponse(data: unknown, status = 200) {
  return NextResponse.json(data, {
    status,
    headers: { "Cache-Control": "private, no-store" },
  });
}

export function isMissingTableError(error: unknown): boolean {
  if (!error || typeof error !== "object") return false;
  const code = "code" in error ? String(error.code) : "";
  const msg = "message" in error ? String(error.message) : "";
  return (
    code === "PGRST205" ||
    code === "42P01" ||
    msg.includes("Could not find the table") ||
    msg.includes('relation "team_tasks" does not exist') ||
    msg.includes('relation "public.team_tasks" does not exist')
  );
}

export function taskFailure(error: unknown) {
  if (error instanceof TaskError) {
    return taskResponse(
      { success: false, error: error.message, ...(error.code ? { code: error.code } : {}) },
      error.status
    );
  }
  if (isMissingTableError(error)) {
    return taskResponse(
      {
        success: false,
        code: "MIGRATION_PENDING",
        error: "Tasks database table is not initialized yet. Run supabase/tasks.sql in Supabase SQL Editor.",
      },
      503
    );
  }
  console.error("Tasks request failed", error instanceof Error ? error.message : error);
  return taskResponse({ success: false, error: "Tasks service unavailable. Please try again." }, 503);
}

export async function taskBody(request: Request) {
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) {
    throw new TaskError("Request origin is not allowed.", 403);
  }
  const raw = await request.text();
  if (raw.length > 40_000) {
    throw new TaskError("Request is too large.", 413);
  }
  try {
    return JSON.parse(raw);
  } catch {
    throw new TaskError("Invalid JSON request body.");
  }
}

export async function readTaskById(db: SupabaseClient<Database>, id: string): Promise<TeamTask> {
  const { data, error } = await db.from("team_tasks").select("*").eq("id", id).maybeSingle();
  if (error) {
    if (isMissingTableError(error)) {
      throw new TaskError(
        "Tasks database table is not initialized yet. Run supabase/tasks.sql in Supabase SQL Editor.",
        503,
        "MIGRATION_PENDING"
      );
    }
    throw new Error("Could not read task.");
  }
  if (!data) {
    throw new TaskError("Task not found.", 404);
  }
  return data as unknown as TeamTask;
}

export async function loadApprovedMembers(db: SupabaseClient<Database>): Promise<TaskMemberOption[]> {
  const { data, error } = await db
    .from("member_accounts")
    .select("id, name, domain, role")
    .eq("is_approved", true)
    .order("name", { ascending: true })
    .limit(1000);

  if (error) throw new Error("Could not load approved members.");
  return (data ?? []) as TaskMemberOption[];
}

export async function computeTaskLeaderboard(
  db: SupabaseClient<Database>,
  preloadedMembers?: TaskMemberOption[]
): Promise<LeaderboardEntry[]> {
  const members = preloadedMembers ?? (await loadApprovedMembers(db));

  const { data: verifiedRows, error } = await db
    .from("team_tasks")
    .select("assignee_member_id, points, verified_at")
    .eq("status", "verified");

  if (error) {
    if (isMissingTableError(error)) {
      throw new TaskError(
        "Tasks database table is not initialized yet. Run supabase/tasks.sql in Supabase SQL Editor.",
        503,
        "MIGRATION_PENDING"
      );
    }
    throw new Error("Could not load points leaderboard.");
  }

  const byMember = new Map<
    string,
    { totalPoints: number; tasksCompleted: number; lastVerifiedAt: string | null }
  >();

  for (const row of verifiedRows ?? []) {
    const existing = byMember.get(row.assignee_member_id) ?? {
      totalPoints: 0,
      tasksCompleted: 0,
      lastVerifiedAt: null,
    };
    existing.totalPoints += row.points;
    existing.tasksCompleted += 1;
    if (
      row.verified_at &&
      (!existing.lastVerifiedAt || Date.parse(row.verified_at) > Date.parse(existing.lastVerifiedAt))
    ) {
      existing.lastVerifiedAt = row.verified_at;
    }
    byMember.set(row.assignee_member_id, existing);
  }

  return members
    .map((m) => {
      const stats = byMember.get(m.id);
      return {
        memberId: m.id,
        name: m.name,
        domain: m.domain,
        role: m.role,
        totalPoints: stats?.totalPoints ?? 0,
        tasksCompleted: stats?.tasksCompleted ?? 0,
        lastVerifiedAt: stats?.lastVerifiedAt ?? null,
      };
    })
    .sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.tasksCompleted !== a.tasksCompleted) return b.tasksCompleted - a.tasksCompleted;
      return a.name.localeCompare(b.name);
    });
}
