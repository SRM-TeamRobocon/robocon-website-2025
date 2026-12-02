import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import {
  computeTaskLeaderboard,
  isMissingTableError,
  loadApprovedMembers,
  requireLeadActor,
  taskBody,
  taskFailure,
  taskResponse,
} from "@/lib/tasks-server";
import { createTaskSchema, TaskError, type TaskEvent, type TeamTask } from "@/lib/tasks";
import { notifyAssigneesTaskAssigned } from "@/lib/task-notifications";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await requireLeadActor();
    const db = createSupabaseAdminClient();

    const members = await loadApprovedMembers(db);

    const { data, error } = await db
      .from("team_tasks")
      .select("*")
      .eq("created_by_key", actor.key)
      .order("created_at", { ascending: false })
      .limit(500);

    if (error) {
      if (isMissingTableError(error)) {
        const fallbackBoard = members
          .map((m) => ({
            memberId: m.id,
            name: m.name,
            domain: m.domain,
            role: m.role,
            totalPoints: 0,
            tasksCompleted: 0,
            lastVerifiedAt: null,
          }))
          .sort((a, b) => a.name.localeCompare(b.name));

        return taskResponse({
          success: true,
          migrationPending: true,
          actor,
          tasks: [],
          members,
          leaderboard: fallbackBoard,
        });
      }
      throw new Error("Could not load assigned tasks.");
    }

    const tasks = (data ?? []) as unknown as TeamTask[];
    const leaderboard = await computeTaskLeaderboard(db, members);

    return taskResponse({
      success: true,
      migrationPending: false,
      actor,
      tasks,
      members,
      leaderboard,
    });
  } catch (error) {
    return taskFailure(error);
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireLeadActor();
    const parsed = createTaskSchema.safeParse(await taskBody(request));
    if (!parsed.success) {
      throw new TaskError(parsed.error.issues[0]?.message || "Invalid task details.");
    }

    const input = parsed.data;
    const uniqueAssigneeIds = Array.from(new Set(input.assigneeIds));

    const db = createSupabaseAdminClient();
    const { data: assignees, error: memberError } = await db
      .from("member_accounts")
      .select("id, name, domain, email, google_email, is_approved")
      .eq("is_approved", true)
      .in("id", uniqueAssigneeIds);

    if (memberError) {
      throw new Error("Could not verify selected members.");
    }
    if (!assignees || assignees.length !== uniqueAssigneeIds.length) {
      throw new TaskError("One or more selected assignees are not approved members.");
    }

    const now = new Date().toISOString();
    const dueIso = input.dueAt ? new Date(input.dueAt).toISOString() : null;

    const rowsToInsert = assignees.map((assignee) => {
      const assignedEvent: TaskEvent = {
        id: crypto.randomUUID(),
        action: "assigned",
        actorKey: actor.key,
        actorName: actor.name,
        actorRole: actor.role,
        progressPercent: 0,
        note: `Assigned task worth ${input.points} pts.`,
        at: now,
      };
      return {
        id: crypto.randomUUID(),
        title: input.title,
        description: input.description,
        priority: input.priority,
        points: input.points,
        due_at: dueIso,
        assignee_member_id: assignee.id,
        assignee_name: assignee.name,
        assignee_domain: assignee.domain,
        created_by_key: actor.key,
        created_by_member_id: actor.memberId,
        created_by_name: actor.name,
        status: "assigned" as const,
        progress_percent: 0,
        progress_note: "",
        proof_url: null,
        has_unverified_update: false,
        submitted_at: null,
        last_progress_at: null,
        review_note: null,
        verified_at: null,
        verified_by_key: null,
        verified_by_name: null,
        events: [assignedEvent] as unknown as Json,
        version: 0,
      };
    });

    const { data: inserted, error: insertError } = await db
      .from("team_tasks")
      .insert(rowsToInsert)
      .select("*");

    if (insertError) {
      if (isMissingTableError(insertError)) {
        throw new TaskError(
          "Tasks database table is not initialized yet. Run supabase/tasks.sql in Supabase SQL Editor.",
          503,
          "MIGRATION_PENDING"
        );
      }
      throw new Error("Could not assign task.");
    }

    await notifyAssigneesTaskAssigned({
      origin: new URL(request.url).origin,
      assignedByName: actor.name,
      title: input.title,
      description: input.description,
      priority: input.priority,
      points: input.points,
      dueAt: dueIso,
      assignees,
    });

    return taskResponse({ success: true, tasks: inserted ?? [] }, 201);
  } catch (error) {
    return taskFailure(error);
  }
}
