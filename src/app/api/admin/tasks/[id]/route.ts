import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { Json } from "@/lib/supabase/types";
import { applyLeadTaskAction, leadTaskActionSchema, TaskError } from "@/lib/tasks";
import { readTaskById, requireLeadActor, taskBody, taskFailure, taskResponse } from "@/lib/tasks-server";
import { notifyAssigneeTaskReviewed } from "@/lib/task-notifications";

export const dynamic = "force-dynamic";

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireLeadActor();
    const { id } = await context.params;
    const parsed = leadTaskActionSchema.safeParse(await taskBody(request));
    if (!parsed.success) {
      throw new TaskError(parsed.error.issues[0]?.message || "Invalid task review action.");
    }

    const db = createSupabaseAdminClient();
    const current = await readTaskById(db, id);
    const now = new Date().toISOString();
    const next = applyLeadTaskAction(current, actor, parsed.data, now);

    const { data: updated, error } = await db
      .from("team_tasks")
      .update({
        title: next.title,
        description: next.description,
        priority: next.priority,
        points: next.points,
        due_at: next.due_at,
        status: next.status,
        progress_percent: next.progress_percent,
        has_unverified_update: next.has_unverified_update,
        review_note: next.review_note,
        verified_at: next.verified_at,
        verified_by_key: next.verified_by_key,
        verified_by_name: next.verified_by_name,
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
      throw new TaskError("This task changed concurrently. Refresh and try again.", 409);
    }

    if (
      parsed.data.action === "verify_done" ||
      parsed.data.action === "request_changes" ||
      parsed.data.action === "verify_update"
    ) {
      await notifyAssigneeTaskReviewed({
        origin: new URL(request.url).origin,
        taskId: current.id,
        taskTitle: current.title,
        points: current.points,
        assigneeMemberId: current.assignee_member_id,
        assigneeName: current.assignee_name,
        leadName: actor.name,
        action: parsed.data.action,
        note: "note" in parsed.data ? parsed.data.note : null,
      });
    }

    return taskResponse({ success: true, task: updated });
  } catch (error) {
    return taskFailure(error);
  }
}

export async function DELETE(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const actor = await requireLeadActor();
    const { id } = await context.params;
    const db = createSupabaseAdminClient();
    const current = await readTaskById(db, id);

    if (current.created_by_key !== actor.key) {
      throw new TaskError(
        `Only ${current.created_by_name} (the lead who assigned this task) can delete it.`,
        403
      );
    }
    if (current.status === "verified") {
      throw new TaskError("Verified tasks cannot be deleted because points have been credited.", 409);
    }

    const { error } = await db.from("team_tasks").delete().eq("id", current.id);
    if (error) {
      throw new Error("Could not delete task.");
    }

    return taskResponse({ success: true });
  } catch (error) {
    return taskFailure(error);
  }
}
