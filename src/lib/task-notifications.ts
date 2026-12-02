import "server-only";
import { getTransporter, logoAttachment, sendMailWithRetry, SMTP_EMAIL } from "@/lib/mailer";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { sendMemberPush } from "@/lib/attendance-push";
import type { TaskPriority } from "@/lib/tasks";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function resolveSiteUrl(origin?: string): string {
  return (process.env.NEXT_PUBLIC_SITE_URL || origin || "https://www.srmteamrobocon.com").replace(/\/$/, "");
}

function formatDue(dueAt: string | null | undefined): string {
  if (!dueAt) return "No deadline";
  const d = new Date(dueAt);
  if (Number.isNaN(d.getTime())) return "No deadline";
  return d.toLocaleString("en-IN", {
    timeZone: "Asia/Kolkata",
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function buildTaskEmailHtml(params: {
  recipientName: string;
  eyebrow: string;
  heading: string;
  intro: string;
  rows: Array<{ label: string; value: string; highlight?: "amber" | "green" | "red" }>;
  noteTitle?: string;
  noteBody?: string | null;
  ctaLabel: string;
  ctaHref: string;
}): string {
  const rowsHtml = params.rows
    .map((row) => {
      const valueColor =
        row.highlight === "amber"
          ? "#fcd34d"
          : row.highlight === "green"
            ? "#6ee7b7"
            : row.highlight === "red"
              ? "#f87171"
              : "#ffffff";
      return `
        <tr>
          <td style="padding:8px 0;border-bottom:1px solid #1f1f1f;color:#9ca3af;font-size:13px;width:140px;vertical-align:top;">
            ${escapeHtml(row.label)}
          </td>
          <td style="padding:8px 0;border-bottom:1px solid #1f1f1f;color:${valueColor};font-size:13px;font-weight:700;vertical-align:top;">
            ${escapeHtml(row.value)}
          </td>
        </tr>`;
    })
    .join("");

  const noteHtml = params.noteBody
    ? `
      <div style="margin:18px 0 0;background:#111111;border:1px solid #2a2a2a;border-left:3px solid #C20000;padding:14px 16px;">
        <p style="margin:0 0 6px;color:#9ca3af;font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:1.5px;">
          ${escapeHtml(params.noteTitle || "Details")}
        </p>
        <p style="margin:0;color:#e5e7eb;font-size:13px;line-height:1.6;white-space:pre-wrap;">${escapeHtml(params.noteBody)}</p>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#000000;font-family:'Segoe UI',Roboto,Arial,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#000000;padding:36px 16px;">
    <tr><td align="center">
      <table width="580" cellpadding="0" cellspacing="0" style="max-width:580px;width:100%;background:#0a0a0a;border:1px solid #C20000;">
        <tr>
          <td style="background:#000000;border-bottom:3px solid #C20000;padding:28px 36px;text-align:center;">
            <img src="cid:robocon_logo" alt="SRM Team Robocon" width="52" height="52" style="display:block;margin:0 auto 12px;" />
            <p style="margin:0 0 6px;color:#C20000;font-size:11px;letter-spacing:3px;text-transform:uppercase;font-weight:700;">
              ${escapeHtml(params.eyebrow)}
            </p>
            <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:800;line-height:1.3;">
              ${escapeHtml(params.heading)}
            </h1>
          </td>
        </tr>
        <tr>
          <td style="padding:30px 36px;">
            <p style="color:#d1d5db;font-size:14px;line-height:1.6;margin:0 0 10px;">
              Hi <strong style="color:#ffffff;">${escapeHtml(params.recipientName)}</strong>,
            </p>
            <p style="color:#e5e7eb;font-size:14px;line-height:1.6;margin:0 0 20px;">
              ${escapeHtml(params.intro)}
            </p>
            <table width="100%" cellpadding="0" cellspacing="0" style="border-top:1px solid #1f1f1f;">
              ${rowsHtml}
            </table>
            ${noteHtml}
            <div style="margin-top:26px;">
              <a href="${escapeHtml(params.ctaHref)}" style="display:inline-block;background:#C20000;color:#ffffff;padding:12px 24px;text-decoration:none;font-size:12px;font-weight:800;letter-spacing:1.5px;text-transform:uppercase;">
                ${escapeHtml(params.ctaLabel)}
              </a>
            </div>
          </td>
        </tr>
        <tr>
          <td style="padding:18px 36px;border-top:1px solid #222222;text-align:center;">
            <p style="color:#6b7280;font-size:11px;margin:0;">SRM Team Robocon · Tasks & Points System</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendTaskMail(recipients: string[], subject: string, html: string) {
  const transporter = getTransporter();
  const uniqueRecipients = Array.from(
    new Set(recipients.map((e) => e.trim().toLowerCase()).filter(Boolean))
  );
  if (!transporter || !SMTP_EMAIL || uniqueRecipients.length === 0) {
    if (!transporter) console.warn("[Tasks Mail] Brevo SMTP transporter unavailable.");
    return;
  }

  try {
    await sendMailWithRetry(transporter, {
      from: `"SRM Team Robocon" <${SMTP_EMAIL}>`,
      to: uniqueRecipients,
      subject,
      html,
      attachments: [logoAttachment()],
    });
  } catch (err) {
    console.error("[Tasks Mail] Send failed:", err instanceof Error ? err.message : err);
  }
}

async function lookupMemberEmails(memberIds: string[]) {
  if (memberIds.length === 0) return new Map<string, { name: string; emails: string[] }>();
  const db = createSupabaseAdminClient();
  const { data } = await db
    .from("member_accounts")
    .select("id, name, email, google_email")
    .in("id", memberIds);

  const map = new Map<string, { name: string; emails: string[] }>();
  for (const row of data ?? []) {
    const emails = [row.email, row.google_email || ""].filter(Boolean);
    map.set(row.id, { name: row.name, emails });
  }
  return map;
}

export async function notifyAssigneesTaskAssigned(params: {
  origin?: string;
  assignedByName: string;
  title: string;
  description: string;
  priority: TaskPriority;
  points: number;
  dueAt: string | null;
  assignees: Array<{ id: string; name: string; email?: string | null; google_email?: string | null }>;
}) {
  const siteUrl = resolveSiteUrl(params.origin);
  const inboxUrl = `${siteUrl}/dashboard/tasks`;

  const missingEmailIds = params.assignees
    .filter((a) => !a.email && !a.google_email)
    .map((a) => a.id);
  const fallbackMap = await lookupMemberEmails(missingEmailIds);

  await Promise.all(
    params.assignees.map(async (assignee) => {
      const fallback = fallbackMap.get(assignee.id);
      const recipients = [
        assignee.email || "",
        assignee.google_email || "",
        ...(fallback?.emails ?? []),
      ].filter(Boolean);

      const html = buildTaskEmailHtml({
        recipientName: assignee.name,
        eyebrow: "New Task Assigned",
        heading: params.title,
        intro: `${params.assignedByName} assigned a new task to your Task Inbox. Update your progress as you work and mark it as done for verification to earn +${params.points} pts.`,
        rows: [
          { label: "Assigned By", value: params.assignedByName },
          { label: "Points Reward", value: `+${params.points} PTS`, highlight: "amber" },
          { label: "Priority", value: params.priority.toUpperCase() },
          { label: "Due Date", value: formatDue(params.dueAt) },
        ],
        noteTitle: "Task Instructions",
        noteBody: params.description || null,
        ctaLabel: "Open Task Inbox",
        ctaHref: inboxUrl,
      });

      await Promise.allSettled([
        sendTaskMail(
          recipients,
          `[Robocon Tasks] Assigned: ${params.title} (+${params.points} pts)`,
          html
        ),
        sendMemberPush(assignee.id, {
          title: "New task assigned",
          body: `${params.assignedByName} assigned "${params.title}" (+${params.points} pts).`,
          tag: `task-assigned-${Date.now()}`,
          url: "/dashboard/tasks",
        }),
      ]);
    })
  );
}

export async function notifyLeadTaskActivity(params: {
  origin?: string;
  taskId: string;
  taskTitle: string;
  points: number;
  assigneeName: string;
  createdByMemberId: string | null;
  createdByName: string;
  action: "update_progress" | "mark_done";
  progressPercent: number;
  note?: string;
  proofUrl?: string | null;
}) {
  if (!params.createdByMemberId) return;

  const siteUrl = resolveSiteUrl(params.origin);
  const assignUrl = `${siteUrl}/dashboard/tasks/assign`;
  const contactMap = await lookupMemberEmails([params.createdByMemberId]);
  const leadContact = contactMap.get(params.createdByMemberId);

  const isDone = params.action === "mark_done";
  const subject = isDone
    ? `[Robocon Tasks] Ready for Verification: ${params.taskTitle} (${params.assigneeName})`
    : `[Robocon Tasks] Progress Update (${params.progressPercent}%): ${params.taskTitle}`;

  const noteCombined = [params.note, params.proofUrl ? `Link: ${params.proofUrl}` : ""]
    .filter(Boolean)
    .join("\n");

  const html = buildTaskEmailHtml({
    recipientName: leadContact?.name || params.createdByName,
    eyebrow: isDone ? "Completion Verification Required" : "Member Progress Update",
    heading: params.taskTitle,
    intro: isDone
      ? `${params.assigneeName} marked this task as done and submitted it for your verification (+${params.points} pts).`
      : `${params.assigneeName} posted a progress update (${params.progressPercent}%) on this task.`,
    rows: [
      { label: "Assignee", value: params.assigneeName },
      { label: "Progress", value: `${params.progressPercent}%`, highlight: isDone ? "green" : "amber" },
      { label: "Task Points", value: `+${params.points} PTS`, highlight: "amber" },
      { label: "Status", value: isDone ? "Awaiting Verification" : "In Progress" },
    ],
    noteTitle: isDone ? "Completion Note" : "Progress Note",
    noteBody: noteCombined || null,
    ctaLabel: "Review & Verify Task",
    ctaHref: assignUrl,
  });

  await Promise.allSettled([
    sendTaskMail(leadContact?.emails ?? [], subject, html),
    sendMemberPush(params.createdByMemberId, {
      title: isDone ? "Task ready for verification" : "Task progress updated",
      body: isDone
        ? `${params.assigneeName} marked "${params.taskTitle}" as done (${params.points} pts).`
        : `${params.assigneeName} updated "${params.taskTitle}" to ${params.progressPercent}%.`,
      tag: `task-review-${params.taskId}`,
      url: "/dashboard/tasks/assign",
    }),
  ]);
}

export async function notifyAssigneeTaskReviewed(params: {
  origin?: string;
  taskId: string;
  taskTitle: string;
  points: number;
  assigneeMemberId: string;
  assigneeName: string;
  leadName: string;
  action: "verify_done" | "verify_update" | "request_changes";
  note?: string | null;
}) {
  const siteUrl = resolveSiteUrl(params.origin);
  const inboxUrl = `${siteUrl}/dashboard/tasks`;
  const contactMap = await lookupMemberEmails([params.assigneeMemberId]);
  const assigneeContact = contactMap.get(params.assigneeMemberId);

  const isVerified = params.action === "verify_done";
  const isChanges = params.action === "request_changes";

  const subject = isVerified
    ? `[Robocon Tasks] Verified! +${params.points} pts awarded — ${params.taskTitle}`
    : isChanges
      ? `[Robocon Tasks] Changes Requested — ${params.taskTitle}`
      : `[Robocon Tasks] Progress Update Verified — ${params.taskTitle}`;

  const eyebrow = isVerified
    ? "Task Verified · Points Credited"
    : isChanges
      ? "Changes Requested"
      : "Progress Update Verified";

  const intro = isVerified
    ? `${params.leadName} verified your completed task. +${params.points} points have been added to your leaderboard score.`
    : isChanges
      ? `${params.leadName} reviewed your submission and requested changes before points can be verified.`
      : `${params.leadName} reviewed and verified your latest progress update.`;

  const html = buildTaskEmailHtml({
    recipientName: assigneeContact?.name || params.assigneeName,
    eyebrow,
    heading: params.taskTitle,
    intro,
    rows: [
      { label: "Reviewed By", value: params.leadName },
      {
        label: "Outcome",
        value: isVerified
          ? "Verified & Completed"
          : isChanges
            ? "Changes Requested"
            : "Progress Verified",
        highlight: isVerified ? "green" : isChanges ? "red" : "amber",
      },
      {
        label: "Points",
        value: isVerified ? `+${params.points} PTS Credited` : `+${params.points} PTS Pending`,
        highlight: isVerified ? "green" : "amber",
      },
    ],
    noteTitle: "Lead Feedback",
    noteBody: params.note || null,
    ctaLabel: "View in Task Inbox",
    ctaHref: inboxUrl,
  });

  const pushTitle = isVerified
    ? "Task verified · Points awarded"
    : isChanges
      ? "Changes requested on task"
      : "Progress update verified";
  const pushBody = isVerified
    ? `${params.leadName} verified "${params.taskTitle}" (+${params.points} pts credited).`
    : isChanges
      ? `${params.leadName} requested changes on "${params.taskTitle}".`
      : `${params.leadName} verified your progress update on "${params.taskTitle}".`;

  await Promise.allSettled([
    sendTaskMail(assigneeContact?.emails ?? [], subject, html),
    sendMemberPush(params.assigneeMemberId, {
      title: pushTitle,
      body: pushBody,
      tag: `task-decision-${params.taskId}`,
      url: "/dashboard/tasks",
    }),
  ]);
}
