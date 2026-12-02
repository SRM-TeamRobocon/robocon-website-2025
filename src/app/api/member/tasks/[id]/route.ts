import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import { applyMemberTaskAction, memberTaskActionSchema, TaskError } from "@/lib/tasks";
import { readTaskById, taskActor, taskBody, taskFailure, taskResponse } from "@/lib/tasks-server";
import { notifyLeadTaskActivity } from "@/lib/task-notifications";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await taskActor();
    const { id } = await context.params;
    const db = createSupabaseAdminClient();
    const task = await readTaskById(db, id);

    const isAssignee = Boolean(actor.memberId && task.assignee_member_id === actor.memberId);
    const isCreator = task.created_by_key === actor.key;
    if (!isAssignee && !isCreator) {
      throw new TaskError("Task not found.", 404);
    }

    return taskResponse({ success: true, task });
  } catch (error) {
    return taskFailure(error);
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await taskActor();
    if (!actor.memberId) {
      throw new TaskError("Only linked member accounts can update assigned tasks.", 403);
    }

    const { id } = await context.params;
    const parsed = memberTaskActionSchema.safeParse(await taskBody(request));
    if (!parsed.success) {
      throw new TaskError(parsed.error.issues[0]?.message || "Invalid task update.");
    }

    const db = createSupabaseAdminClient();
    const current = await readTaskById(db, id);
    const now = new Date().toISOString();
    const next = applyMemberTaskAction(current, actor, parsed.data, now);

    const { data: updated, error } = await db
      .from("team_tasks")
      .update({
        status: next.status,
        progress_percent: next.progress_percent,
        progress_note: next.progress_note,
        proof_url: next.proof_url,
        has_unverified_update: next.has_unverified_update,
        submitted_at: next.submitted_at,
        last_progress_at: next.last_progress_at,
        events: next.events as unknown as Json,
        version: next.version,
      })
      .eq("id", current.id)
      .eq("version", parsed.data.version)
      .select("*")
      .maybeSingle();

    if (error) {
      throw new Error("Could not update task.");
    }
    if (!updated) {
      throw new TaskError("This task was updated concurrently. Refresh and try again.", 409);
    }

    await notifyLeadTaskActivity({
      origin: new URL(request.url).origin,
      taskId: current.id,
      taskTitle: current.title,
      points: current.points,
      assigneeName: actor.name,
      createdByMemberId: current.created_by_member_id,
      createdByName: current.created_by_name,
      action: parsed.data.action,
      progressPercent: next.progress_percent,
      note: parsed.data.note,
      proofUrl: next.proof_url,
    });

    return taskResponse({ success: true, task: updated });
  } catch (error) {
    return taskFailure(error);
  }
}
