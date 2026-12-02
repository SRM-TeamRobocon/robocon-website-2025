import { z } from "zod";
import type { SessionRole } from "@/lib/session";

export type TaskPriority = "low" | "medium" | "high" | "urgent";
export type TaskStatus =
  | "assigned"
  | "in_progress"
  | "pending_verification"
  | "changes_requested"
  | "verified";

export type TaskEventAction =
  | "assigned"
  | "progress_updated"
  | "submitted_done"
  | "update_verified"
  | "changes_requested"
  | "verified"
  | "edited";

export interface TaskEvent {
  id: string;
  action: TaskEventAction;
  actorKey: string;
  actorName: string;
  actorRole: SessionRole;
  progressPercent?: number;
  note?: string | null;
  proofUrl?: string | null;
  pointsAwarded?: number;
  verified?: boolean;
  at: string;
}

export interface TeamTask {
  id: string;
  title: string;
  description: string;
  priority: TaskPriority;
  points: number;
  due_at: string | null;
  assignee_member_id: string;
  assignee_name: string;
  assignee_domain: string;
  created_by_key: string;
  created_by_member_id: string | null;
  created_by_name: string;
  status: TaskStatus;
  progress_percent: number;
  progress_note: string;
  proof_url: string | null;
  has_unverified_update: boolean;
  submitted_at: string | null;
  last_progress_at: string | null;
  review_note: string | null;
  verified_at: string | null;
  verified_by_key: string | null;
  verified_by_name: string | null;
  events: TaskEvent[];
  version: number;
  created_at: string;
  updated_at: string;
}

export interface TaskActor {
  key: string;
  role: SessionRole;
  memberId: string | null;
  name: string;
  domain: string | null;
  canAssign?: boolean;
}

export const TASK_ASSIGNER_NAMES = [
  "DAKSH KOTHARI",
  "ABHISHEK KUMAR",
] as const;

export function normalizeMemberName(name: string | null | undefined): string {
  return (name ?? "").trim().replace(/\s+/g, " ").toUpperCase();
}

export function canAssignTasks(identity: {
  role?: string | null;
  name?: string | null;
}): boolean {
  if (identity.role === "lead" || identity.role === "admin") return true;
  const normalized = normalizeMemberName(identity.name);
  if (!normalized) return false;
  return (TASK_ASSIGNER_NAMES as readonly string[]).includes(normalized);
}

export interface TaskMemberOption {
  id: string;
  name: string;
  domain: string;
  role: string;
}

export interface LeaderboardEntry {
  memberId: string;
  name: string;
  domain: string;
  role: string;
  totalPoints: number;
  tasksCompleted: number;
  lastVerifiedAt: string | null;
}

export class TaskError extends Error {
  constructor(
    message: string,
    public status = 400,
    public code?: string
  ) {
    super(message);
  }
}

const optionalProofUrl = z
  .string()
  .trim()
  .max(500, "Link must be 500 characters or fewer.")
  .refine(
    (val) => {
      if (!val) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    },
    { message: "Enter a valid http:// or https:// link." }
  )
  .optional()
  .default("");

const optionalDueAt = z
  .string()
  .trim()
  .nullable()
  .optional()
  .transform((val) => (val ? val : null))
  .refine((val) => val === null || !Number.isNaN(Date.parse(val)), {
    message: "Enter a valid due date.",
  });

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(1, "Task title is required.").max(160, "Title must be 160 characters or fewer."),
    description: z.string().trim().max(4000, "Description must be 4000 characters or fewer.").default(""),
    priority: z.enum(["low", "medium", "high", "urgent"]).default("medium"),
    points: z.number().int("Points must be a whole number.").min(1, "Points must be at least 1.").max(10000, "Points cannot exceed 10,000."),
    dueAt: optionalDueAt,
    assigneeIds: z
      .array(z.string().uuid("Invalid member selection."))
      .min(1, "Select at least one team member.")
      .max(100, "Cannot assign to more than 100 members at once."),
  })
  .strict();

export const memberTaskActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("update_progress"),
      progressPercent: z.number().int().min(0).max(99, "Use Mark as Done to submit at 100% completion."),
      note: z.string().trim().min(1, "Write a short progress update.").max(2000),
      proofUrl: optionalProofUrl,
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      action: z.literal("mark_done"),
      note: z.string().trim().max(2000).optional().default(""),
      proofUrl: optionalProofUrl,
      version: z.number().int().min(0),
    })
    .strict(),
]);

export const leadTaskActionSchema = z.discriminatedUnion("action", [
  z
    .object({
      action: z.literal("verify_update"),
      note: z.string().trim().max(2000).optional().default(""),
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      action: z.literal("verify_done"),
      note: z.string().trim().max(2000).optional().default(""),
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      action: z.literal("request_changes"),
      note: z.string().trim().min(1, "Provide a note explaining what changes are needed.").max(2000),
      version: z.number().int().min(0),
    })
    .strict(),
  z
    .object({
      action: z.literal("edit"),
      title: z.string().trim().min(1, "Task title is required.").max(160),
      description: z.string().trim().max(4000).default(""),
      priority: z.enum(["low", "medium", "high", "urgent"]),
      points: z.number().int().min(1).max(10000),
      dueAt: optionalDueAt,
      version: z.number().int().min(0),
    })
    .strict(),
]);

export type CreateTaskInput = z.infer<typeof createTaskSchema>;
export type MemberTaskActionInput = z.infer<typeof memberTaskActionSchema>;
export type LeadTaskActionInput = z.infer<typeof leadTaskActionSchema>;

function makeEventId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `evt-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;
}

/**
 * Pure state transition for assignee progress updates and task completion submission.
 */
export function applyMemberTaskAction(
  task: TeamTask,
  actor: TaskActor,
  input: MemberTaskActionInput,
  now: string
): TeamTask {
  if (!actor.memberId || task.assignee_member_id !== actor.memberId) {
    throw new TaskError("You can only update tasks assigned to you.", 403);
  }
  if (input.version !== task.version) {
    throw new TaskError("This task was updated recently. Refresh and try again.", 409);
  }
  if (task.status === "verified") {
    throw new TaskError("This task has already been verified and credited.", 409);
  }
  if (task.status === "pending_verification") {
    throw new TaskError("This task is already marked as done and awaiting lead verification.", 409);
  }
  if (task.events.length >= 500) {
    throw new TaskError("Activity limit reached for this task.", 409);
  }

  const nextEvents = [...task.events];
  const proofUrl = input.proofUrl ? input.proofUrl : null;

  if (input.action === "update_progress") {
    nextEvents.push({
      id: makeEventId(),
      action: "progress_updated",
      actorKey: actor.key,
      actorName: actor.name,
      actorRole: actor.role,
      progressPercent: input.progressPercent,
      note: input.note,
      proofUrl,
      verified: false,
      at: now,
    });

    return {
      ...task,
      status: "in_progress",
      progress_percent: input.progressPercent,
      progress_note: input.note,
      proof_url: proofUrl ?? task.proof_url,
      has_unverified_update: true,
      last_progress_at: now,
      events: nextEvents,
      version: task.version + 1,
      updated_at: now,
    };
  }

  // mark_done
  nextEvents.push({
    id: makeEventId(),
    action: "submitted_done",
    actorKey: actor.key,
    actorName: actor.name,
    actorRole: actor.role,
    progressPercent: 100,
    note: input.note || "Marked task as done for verification.",
    proofUrl,
    verified: false,
    at: now,
  });

  return {
    ...task,
    status: "pending_verification",
    progress_percent: 100,
    progress_note: input.note || task.progress_note,
    proof_url: proofUrl ?? task.proof_url,
    has_unverified_update: true,
    submitted_at: now,
    last_progress_at: now,
    events: nextEvents,
    version: task.version + 1,
    updated_at: now,
  };
}

/**
 * Pure state transition for the assigning lead's verification, feedback, or edits.
 */
export function applyLeadTaskAction(
  task: TeamTask,
  actor: TaskActor,
  input: LeadTaskActionInput,
  now: string
): TeamTask {
  if (!canAssignTasks(actor) && !actor.canAssign) {
    throw new TaskError("Only team leads or authorized task assigners can verify or manage assigned tasks.", 403);
  }
  if (task.created_by_key !== actor.key) {
    throw new TaskError(`Only ${task.created_by_name} (the lead who assigned this task) can verify or edit it.`, 403);
  }
  if (input.version !== task.version) {
    throw new TaskError("This task changed. Refresh before taking action.", 409);
  }
  if (task.events.length >= 500) {
    throw new TaskError("Activity limit reached for this task.", 409);
  }

  if (input.action === "edit") {
    if (task.status === "verified") {
      throw new TaskError("Cannot edit a task after points have been verified.", 409);
    }
    const nextEvents = [
      ...task.events,
      {
        id: makeEventId(),
        action: "edited" as const,
        actorKey: actor.key,
        actorName: actor.name,
        actorRole: actor.role,
        note: `Updated task details (${input.points} pts, ${input.priority} priority).`,
        at: now,
      },
    ];
    return {
      ...task,
      title: input.title,
      description: input.description,
      priority: input.priority,
      points: input.points,
      due_at: input.dueAt ?? null,
      events: nextEvents,
      version: task.version + 1,
      updated_at: now,
    };
  }

  if (task.status === "verified") {
    throw new TaskError("This task is already verified.", 409);
  }

  if (input.action === "verify_update") {
    if (!task.has_unverified_update && task.status !== "in_progress") {
      throw new TaskError("There are no unverified progress updates on this task.", 409);
    }
    if (task.status === "pending_verification") {
      throw new TaskError("Task is marked as done. Use Verify & Award Points or Request Changes.", 409);
    }

    const updatedEvents = task.events.map((evt) =>
      evt.action === "progress_updated" && !evt.verified ? { ...evt, verified: true } : evt
    );
    updatedEvents.push({
      id: makeEventId(),
      action: "update_verified",
      actorKey: actor.key,
      actorName: actor.name,
      actorRole: actor.role,
      progressPercent: task.progress_percent,
      note: input.note || "Progress update verified by lead.",
      verified: true,
      at: now,
    });

    return {
      ...task,
      has_unverified_update: false,
      review_note: input.note || task.review_note,
      events: updatedEvents,
      version: task.version + 1,
      updated_at: now,
    };
  }

  if (input.action === "request_changes") {
    const updatedEvents = [
      ...task.events,
      {
        id: makeEventId(),
        action: "changes_requested" as const,
        actorKey: actor.key,
        actorName: actor.name,
        actorRole: actor.role,
        progressPercent: task.progress_percent === 100 ? 90 : task.progress_percent,
        note: input.note,
        at: now,
      },
    ];

    return {
      ...task,
      status: "changes_requested",
      progress_percent: task.progress_percent === 100 ? 90 : task.progress_percent,
      has_unverified_update: false,
      review_note: input.note,
      events: updatedEvents,
      version: task.version + 1,
      updated_at: now,
    };
  }

  // verify_done: completes verification & awards points to assignee
  const updatedEvents = task.events.map((evt) =>
    (evt.action === "progress_updated" || evt.action === "submitted_done") && !evt.verified
      ? { ...evt, verified: true }
      : evt
  );
  updatedEvents.push({
    id: makeEventId(),
    action: "verified",
    actorKey: actor.key,
    actorName: actor.name,
    actorRole: actor.role,
    progressPercent: 100,
    note: input.note || `Verified completion and awarded ${task.points} pts.`,
    pointsAwarded: task.points,
    verified: true,
    at: now,
  });

  return {
    ...task,
    status: "verified",
    progress_percent: 100,
    has_unverified_update: false,
    review_note: input.note || task.review_note,
    verified_at: now,
    verified_by_key: actor.key,
    verified_by_name: actor.name,
    events: updatedEvents,
    version: task.version + 1,
    updated_at: now,
  };
}

export function isTaskOverdue(dueAt: string | null | undefined, status: TaskStatus, nowMs = Date.now()): boolean {
  if (!dueAt || status === "verified") return false;
  const parsed = Date.parse(dueAt);
  if (Number.isNaN(parsed)) return false;
  return nowMs > parsed;
}
