"use client";

import React, { useMemo, useState } from "react";
import { Trophy, Search, ChevronDown, ChevronUp, CheckCircle2 } from "lucide-react";
import type { LeaderboardEntry } from "@/lib/tasks";
import { formatTaskDate } from "./TaskStatusBadge";
import { SkeletonBox } from "@/components/ui/RoboconSkeleton";

interface TaskLeaderboardProps {
  entries: LeaderboardEntry[];
  currentMemberId: string | null;
  loading?: boolean;
}

export function TaskLeaderboard({
  entries,
  currentMemberId,
  loading = false,
}: TaskLeaderboardProps) {
  const [search, setSearch] = useState("");
  const [domainFilter, setDomainFilter] = useState("all");
  const [viewMode, setViewMode] = useState<"top3" | "top5" | "all">("top3");

  const domains = useMemo(
    () => Array.from(new Set(entries.map((e) => e.domain).filter(Boolean))).sort(),
    [entries]
  );

  // Rank map preserves global rank across filters
  const globalRankMap = useMemo(() => {
    const map = new Map<string, number>();
    entries.forEach((entry, idx) => map.set(entry.memberId, idx + 1));
    return map;
  }, [entries]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries.filter((entry) => {
      if (domainFilter !== "all" && entry.domain !== domainFilter) return false;
      if (
        q &&
        !entry.name.toLowerCase().includes(q) &&
        !entry.domain.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });
  }, [entries, domainFilter, search]);

  const displayed = useMemo(() => {
    if (viewMode === "all") return filtered;
    if (viewMode === "top5") return filtered.slice(0, 5);
    return filtered.slice(0, 3);
  }, [filtered, viewMode]);

  return (
    <section className="border border-white/10 bg-black p-5 sm:p-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between border-b border-white/10 pb-4 mb-4">
        <div className="flex items-center gap-2.5">
          <Trophy className="w-5 h-5 text-amber-400 shrink-0" />
          <h2 className="text-sm font-bold uppercase tracking-widest text-white">
            Points Leaderboard
          </h2>
        </div>

        <div className="flex flex-col sm:flex-row gap-2">
          <label className="relative min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-gray-500" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search member..."
              className="w-full border border-white/15 bg-black/60 py-1.5 pl-8 pr-3 text-xs text-white placeholder:text-gray-500 focus:border-red focus:outline-none"
            />
          </label>
          <select
            value={domainFilter}
            onChange={(e) => setDomainFilter(e.target.value)}
            aria-label="Filter leaderboard by domain"
            className="border border-white/15 bg-black py-1.5 px-3 text-xs text-white focus:border-red focus:outline-none"
          >
            <option value="all">All domains</option>
            {domains.map((domain) => (
              <option key={domain} value={domain}>
                {domain}
              </option>
            ))}
          </select>
        </div>
      </div>

      {loading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <SkeletonBox key={i} className="h-10 w-full" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <p className="py-6 text-sm text-gray-400">No members match these filters.</p>
      ) : (
        <>
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-left text-sm">
              <thead>
                <tr className="border-b border-white/10 text-[10px] font-bold uppercase tracking-widest text-gray-500">
                  <th className="pb-2.5 w-14 text-center">#</th>
                  <th className="pb-2.5">Member</th>
                  <th className="pb-2.5">Domain</th>
                  <th className="pb-2.5 text-right">Verified Tasks</th>
                  <th className="pb-2.5 text-right">Last Verified</th>
                  <th className="pb-2.5 text-right">Points</th>
                </tr>
              </thead>
              <tbody>
                {displayed.map((entry) => {
                  const rank = globalRankMap.get(entry.memberId) ?? 0;
                  const isMe = Boolean(currentMemberId && entry.memberId === currentMemberId);
                  return (
                    <tr
                      key={entry.memberId}
                      className={`border-b border-white/5 transition-colors ${
                        isMe ? "bg-red/[0.06]" : "hover:bg-white/[0.03]"
                      }`}
                    >
                      <td className={`py-2.5 text-center ${isMe ? "border-l-2 border-red" : ""}`}>
                        {rank === 1 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center border border-amber-500/60 bg-amber-500/20 text-xs font-bold text-amber-300 tabular-nums">
                            1
                          </span>
                        ) : rank === 2 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center border border-slate-300/45 bg-slate-300/20 text-xs font-bold text-slate-200 tabular-nums">
                            2
                          </span>
                        ) : rank === 3 ? (
                          <span className="inline-flex h-6 w-6 items-center justify-center border border-amber-700/50 bg-amber-700/20 text-xs font-bold text-amber-500 tabular-nums">
                            3
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500 tabular-nums">{rank}</span>
                        )}
                      </td>
                      <td className="py-2.5 font-bold text-white">
                        <div className="flex items-center gap-2">
                          <span>{entry.name}</span>
                          {isMe && (
                            <span className="border border-red/40 bg-red/20 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider text-red">
                              YOU
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="py-2.5 text-xs text-gray-400">{entry.domain}</td>
                      <td className="py-2.5 text-right text-xs text-gray-300 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3 text-emerald-400" />
                          {entry.tasksCompleted}
                        </span>
                      </td>
                      <td className="py-2.5 text-right text-xs text-gray-500 tabular-nums">
                        {entry.lastVerifiedAt ? formatTaskDate(entry.lastVerifiedAt) : "—"}
                      </td>
                      <td className="py-2.5 text-right font-bold tabular-nums">
                        <span
                          className={
                            entry.totalPoints > 0 ? "text-amber-300" : "text-gray-500"
                          }
                        >
                          {entry.totalPoints} pts
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filtered.length > 3 && (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-white/10 pt-3 text-xs text-gray-400">
              <span>
                Showing <strong className="text-white tabular-nums">{displayed.length}</strong> of{" "}
                <strong className="text-white tabular-nums">{filtered.length}</strong>
              </span>
              <div className="flex items-center gap-3">
                {viewMode === "top3" && (
                  <button
                    type="button"
                    onClick={() => setViewMode(filtered.length > 5 ? "top5" : "all")}
                    className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    Show more
                    <ChevronDown className="w-3.5 h-3.5" />
                  </button>
                )}
                {viewMode === "top5" && (
                  <>
                    <button
                      type="button"
                      onClick={() => setViewMode("all")}
                      className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200 transition-colors"
                    >
                      Show all ({filtered.length})
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setViewMode("top3")}
                      className="inline-flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
                    >
                      Show less
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {viewMode === "all" && (
                  <button
                    type="button"
                    onClick={() => setViewMode("top3")}
                    className="inline-flex items-center gap-1 font-bold text-amber-300 hover:text-amber-200 transition-colors"
                  >
                    Show less
                    <ChevronUp className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </section>
  );
}
