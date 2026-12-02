import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { computeTaskLeaderboard, isMissingTableError, loadApprovedMembers, taskActor, taskFailure, taskResponse } from "@/lib/tasks-server";
import { type TeamTask } from "@/lib/tasks";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const actor = await taskActor();
    const db = createSupabaseAdminClient();
    const members = await loadApprovedMembers(db);

    let tasks: TeamTask[] = [];
    let migrationPending = false;

    if (actor.memberId) {
      const { data, error } = await db
        .from("team_tasks")
        .select("*")
        .eq("assignee_member_id", actor.memberId)
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) {
        if (isMissingTableError(error)) {
          migrationPending = true;
        } else {
          throw new Error("Could not load task inbox.");
        }
      } else {
        tasks = (data ?? []) as unknown as TeamTask[];
      }
    }

    let leaderboard;
    if (migrationPending) {
      leaderboard = members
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
    } else {
      try {
        leaderboard = await computeTaskLeaderboard(db, members);
      } catch (err) {
        if (err && typeof err === "object" && "code" in err && err.code === "MIGRATION_PENDING") {
          migrationPending = true;
          leaderboard = members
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
        } else {
          throw err;
        }
      }
    }

    const myRankIdx = actor.memberId
      ? leaderboard.findIndex((entry) => entry.memberId === actor.memberId)
      : -1;
    const myBoardEntry = myRankIdx >= 0 ? leaderboard[myRankIdx] : null;

    return taskResponse({
      success: true,
      migrationPending,
      actor,
      tasks,
      leaderboard,
      mySummary: {
        totalPoints: myBoardEntry?.totalPoints ?? 0,
        tasksCompleted: myBoardEntry?.tasksCompleted ?? 0,
        rank: myRankIdx >= 0 ? myRankIdx + 1 : null,
        totalMembers: leaderboard.length,
        activeCount: tasks.filter((t) => t.status === "assigned" || t.status === "in_progress" || t.status === "changes_requested").length,
        pendingVerificationCount: tasks.filter((t) => t.status === "pending_verification").length,
        verifiedCount: tasks.filter((t) => t.status === "verified").length,
      },
    });
  } catch (error) {
    return taskFailure(error);
  }
}
