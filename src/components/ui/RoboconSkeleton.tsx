import React from "react";

interface SkeletonBoxProps {
  className?: string;
  accent?: boolean;
}

export function SkeletonBox({ className = "", accent = false }: SkeletonBoxProps) {
  return (
    <div
      aria-hidden="true"
      className={`${accent ? "robocon-skeleton-red" : "robocon-skeleton"} ${className}`.trim()}
    />
  );
}

export function RootPageSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading page"
      className="min-h-screen bg-black text-white flex flex-col"
    >
      {/* Top navigation placeholder bar */}
      <header className="w-full border-b border-white/10 bg-black/95 px-6 md:px-10 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SkeletonBox accent className="h-9 w-9" />
          <SkeletonBox className="h-4 w-32" />
        </div>
        <div className="hidden md:flex items-center gap-6">
          <SkeletonBox className="h-3 w-16" />
          <SkeletonBox className="h-3 w-20" />
          <SkeletonBox className="h-3 w-16" />
          <SkeletonBox className="h-3 w-14" />
          <SkeletonBox accent className="h-8 w-24" />
        </div>
        <SkeletonBox className="md:hidden h-8 w-8" />
      </header>

      {/* Hero HUD placeholder */}
      <main className="flex-1 flex flex-col items-center justify-center px-6 py-20">
        <div className="w-full max-w-5xl robocon-hud-box robocon-hud-scan p-8 md:p-14 space-y-8">
          <div className="flex items-center justify-between border-b border-white/10 pb-4">
            <SkeletonBox accent className="h-3 w-28" />
            <SkeletonBox className="h-3 w-20" />
          </div>
          <div className="space-y-4 max-w-2xl mx-auto flex flex-col items-center">
            <SkeletonBox accent className="h-10 md:h-14 w-3/4" />
            <SkeletonBox className="h-4 w-full" />
            <SkeletonBox className="h-4 w-2/3" />
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-4">
            <SkeletonBox className="h-24 w-full" />
            <SkeletonBox accent className="h-24 w-full" />
            <SkeletonBox className="h-24 w-full" />
          </div>
        </div>
      </main>
    </div>
  );
}

type PublicVariant = "cards" | "team" | "gallery" | "blog" | "article";

interface PublicPageSkeletonProps {
  variant?: PublicVariant;
}

export function PublicPageSkeleton({ variant = "cards" }: PublicPageSkeletonProps) {
  return (
    <div
      role="status"
      aria-label="Loading content"
      className="min-h-screen bg-black text-white flex flex-col"
    >
      {/* Static header strip matching public navbar height */}
      <header className="w-full border-b border-white/10 bg-black/95 px-6 md:px-10 h-20 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <SkeletonBox accent className="h-9 w-9" />
          <SkeletonBox className="h-4 w-28" />
        </div>
        <div className="hidden md:flex items-center gap-6">
          <SkeletonBox className="h-3 w-16" />
          <SkeletonBox className="h-3 w-20" />
          <SkeletonBox className="h-3 w-16" />
          <SkeletonBox className="h-3 w-16" />
          <SkeletonBox accent className="h-8 w-24" />
        </div>
        <SkeletonBox className="md:hidden h-8 w-8" />
      </header>

      <main className="flex-1 w-full max-w-[1200px] mx-auto px-6 pt-16 md:pt-24 pb-20 space-y-12">
        {/* Page title banner */}
        <div className="flex flex-col items-center text-center space-y-4">
          <SkeletonBox accent className="h-3 w-24" />
          <SkeletonBox className="h-10 md:h-12 w-64 md:w-80" />
          <SkeletonBox className="h-4 w-72 md:w-96" />
        </div>

        {variant === "cards" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-4">
                <SkeletonBox className="h-48 w-full" />
                <div className="space-y-2.5">
                  <SkeletonBox accent className="h-3 w-20" />
                  <SkeletonBox className="h-6 w-3/4" />
                  <SkeletonBox className="h-3 w-full" />
                  <SkeletonBox className="h-3 w-5/6" />
                </div>
              </div>
            ))}
          </div>
        )}

        {variant === "team" && (
          <div className="space-y-10">
            <div className="flex flex-wrap justify-center gap-3">
              {Array.from({ length: 4 }).map((_, idx) => (
                <SkeletonBox key={idx} accent={idx === 0} className="h-9 w-28" />
              ))}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {Array.from({ length: 8 }).map((_, idx) => (
                <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-3">
                  <SkeletonBox className="aspect-square w-full" />
                  <SkeletonBox className="h-5 w-3/4 mx-auto" />
                  <SkeletonBox accent className="h-3 w-1/2 mx-auto" />
                </div>
              ))}
            </div>
          </div>
        )}

        {variant === "gallery" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {Array.from({ length: 9 }).map((_, idx) => (
              <div key={idx} className="robocon-hud-box robocon-hud-scan p-2">
                <SkeletonBox className={idx % 3 === 0 ? "h-72 w-full" : "h-56 w-full"} />
              </div>
            ))}
          </div>
        )}

        {variant === "blog" && (
          <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {Array.from({ length: 6 }).map((_, idx) => (
              <div key={idx} className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
                <SkeletonBox className="h-44 w-full" />
                <div className="flex items-center justify-between">
                  <SkeletonBox accent className="h-3 w-20" />
                  <SkeletonBox className="h-3 w-16" />
                </div>
                <SkeletonBox className="h-6 w-11/12" />
                <SkeletonBox className="h-3 w-full" />
                <SkeletonBox className="h-3 w-4/5" />
              </div>
            ))}
          </div>
        )}

        {variant === "article" && (
          <div className="max-w-3xl mx-auto space-y-8">
            <div className="robocon-hud-box robocon-hud-scan p-6 space-y-4">
              <div className="flex items-center gap-3">
                <SkeletonBox accent className="h-4 w-24" />
                <SkeletonBox className="h-4 w-28" />
              </div>
              <SkeletonBox className="h-10 w-5/6" />
              <SkeletonBox className="h-64 md:h-80 w-full" />
            </div>
            <div className="space-y-3">
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-11/12" />
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-4/5" />
              <SkeletonBox className="h-4 w-full" />
              <SkeletonBox className="h-4 w-3/4" />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export function BazaarGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading inventory"
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
          <SkeletonBox className="h-40 w-full" />
          <div className="flex items-center justify-between">
            <SkeletonBox accent className="h-3 w-20" />
            <SkeletonBox className="h-3 w-14" />
          </div>
          <SkeletonBox className="h-5 w-3/4" />
          <div className="flex items-center justify-between pt-2 border-t border-white/10">
            <SkeletonBox className="h-4 w-20" />
            <SkeletonBox accent className="h-8 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function SplitCardsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading splits"
      className="grid gap-4 md:grid-cols-2"
    >
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-5 w-44" />
            <SkeletonBox accent className="h-5 w-16" />
          </div>
          <SkeletonBox className="h-3 w-56" />
          <div className="flex items-center justify-between pt-3 border-t border-white/10">
            <SkeletonBox className="h-6 w-24" />
            <SkeletonBox className="h-4 w-28" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function DashboardSplitDetailSkeleton() {
  return (
    <div role="status" aria-label="Loading split details" className="space-y-6">
      <div className="robocon-hud-box robocon-hud-scan p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <SkeletonBox accent className="h-3 w-24" />
            <SkeletonBox className="h-7 w-64" />
          </div>
          <SkeletonBox accent className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
          <SkeletonBox className="h-20 w-full" />
          <SkeletonBox className="h-20 w-full" />
          <SkeletonBox className="h-20 w-full" />
        </div>
      </div>
      <div className="robocon-hud-box p-5 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="flex items-center justify-between border border-white/10 p-3">
            <div className="space-y-1.5">
              <SkeletonBox className="h-4 w-36" />
              <SkeletonBox className="h-3 w-24" />
            </div>
            <SkeletonBox accent className="h-7 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function ListRowsSkeleton({ rows = 5 }: { rows?: number }) {
  return (
    <div role="status" aria-label="Loading list" className="space-y-3">
      {Array.from({ length: rows }).map((_, idx) => (
        <div
          key={idx}
          className="robocon-hud-box robocon-hud-scan p-4 flex items-center justify-between gap-4"
        >
          <div className="space-y-2 flex-1">
            <SkeletonBox className="h-4 w-2/5" />
            <SkeletonBox className="h-3 w-3/5" />
          </div>
          <SkeletonBox accent className="h-8 w-24 shrink-0" />
        </div>
      ))}
    </div>
  );
}

export function DashboardWorkspaceSkeleton() {
  return (
    <div role="status" aria-label="Loading workspace" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <SkeletonBox accent className="h-3 w-24" />
          <SkeletonBox className="h-8 w-56" />
        </div>
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-28" />
          <SkeletonBox accent className="h-9 w-32" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-3">
            <SkeletonBox accent={idx === 0} className="h-3 w-20" />
            <SkeletonBox className="h-7 w-24" />
            <SkeletonBox className="h-2.5 w-32" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 robocon-hud-box robocon-hud-scan p-5 space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-white/10">
            <SkeletonBox accent className="h-4 w-36" />
            <SkeletonBox className="h-4 w-20" />
          </div>
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-14 w-full" />
          ))}
        </div>
        <div className="robocon-hud-box robocon-hud-scan p-5 space-y-3">
          <SkeletonBox accent className="h-4 w-32" />
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-12 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function DashboardAttendanceSkeleton() {
  return (
    <div role="status" aria-label="Loading attendance" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <SkeletonBox accent className="h-3 w-28" />
          <SkeletonBox className="h-8 w-52" />
        </div>
        <SkeletonBox accent className="h-10 w-36" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="robocon-hud-box robocon-hud-scan p-5 space-y-3">
          <SkeletonBox accent className="h-4 w-32" />
          {Array.from({ length: 5 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-11 w-full" />
          ))}
        </div>
        <div className="lg:col-span-2 robocon-hud-box robocon-hud-scan p-5 space-y-3">
          <SkeletonBox accent className="h-4 w-40" />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonBox key={idx} className="h-24 w-full" />
            ))}
          </div>
        </div>
      </div>

      <div className="robocon-hud-box p-5 space-y-3">
        <SkeletonBox className="h-4 w-44" />
        {Array.from({ length: 5 }).map((_, idx) => (
          <SkeletonBox key={idx} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}

export function DashboardTasksSkeleton() {
  return (
    <div role="status" aria-label="Loading tasks" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <SkeletonBox accent className="h-3 w-24" />
          <SkeletonBox className="h-8 w-44" />
        </div>
        <SkeletonBox accent className="h-9 w-32" />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-3">
          <div className="flex gap-2 pb-1">
            {Array.from({ length: 4 }).map((_, idx) => (
              <SkeletonBox key={idx} accent={idx === 0} className="h-8 w-24" />
            ))}
          </div>
          {Array.from({ length: 4 }).map((_, idx) => (
            <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-3">
              <div className="flex items-center justify-between">
                <SkeletonBox className="h-5 w-1/2" />
                <SkeletonBox accent className="h-5 w-20" />
              </div>
              <SkeletonBox className="h-3 w-3/4" />
              <div className="flex justify-between pt-2">
                <SkeletonBox className="h-3 w-28" />
                <SkeletonBox className="h-7 w-24" />
              </div>
            </div>
          ))}
        </div>

        <div className="robocon-hud-box robocon-hud-scan p-5 space-y-3">
          <SkeletonBox accent className="h-4 w-36" />
          {Array.from({ length: 3 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-12 w-full" />
          ))}
          <SkeletonBox className="h-8 w-full" />
        </div>
      </div>
    </div>
  );
}

export function TableSkeleton({
  rows = 6,
  cols = 4,
}: {
  rows?: number;
  cols?: number;
}) {
  return (
    <div
      role="status"
      aria-label="Loading table"
      className="robocon-hud-box robocon-hud-scan p-4 space-y-3"
    >
      <div
        className="grid gap-3 border-b border-white/10 pb-3"
        style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: cols }).map((_, idx) => (
          <SkeletonBox key={idx} accent={idx === 0} className="h-3.5 w-3/4" />
        ))}
      </div>
      <div className="space-y-2.5">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="grid gap-3 py-1"
            style={{ gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBox
                key={c}
                className={c === 0 ? "h-4 w-5/6" : "h-4 w-2/3"}
              />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function FormSkeleton({ fields = 5 }: { fields?: number }) {
  return (
    <div
      role="status"
      aria-label="Loading form"
      className="max-w-3xl robocon-hud-box robocon-hud-scan p-6 space-y-5"
    >
      <div className="space-y-2 border-b border-white/10 pb-4">
        <SkeletonBox accent className="h-3 w-24" />
        <SkeletonBox className="h-7 w-56" />
      </div>
      <div className="space-y-4">
        {Array.from({ length: fields }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <SkeletonBox className="h-3 w-28" />
            <SkeletonBox className="h-10 w-full" />
          </div>
        ))}
      </div>
      <div className="flex justify-end gap-3 pt-2">
        <SkeletonBox className="h-10 w-24" />
        <SkeletonBox accent className="h-10 w-32" />
      </div>
    </div>
  );
}

export function CalendarSkeleton() {
  return (
    <div role="status" aria-label="Loading calendar" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <SkeletonBox accent className="h-8 w-44" />
        <div className="flex gap-2">
          <SkeletonBox className="h-9 w-24" />
          <SkeletonBox className="h-9 w-24" />
        </div>
      </div>
      <div className="robocon-hud-box robocon-hud-scan p-4 space-y-3">
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 7 }).map((_, idx) => (
            <SkeletonBox key={idx} accent={idx === 0} className="h-4 w-full" />
          ))}
        </div>
        <div className="grid grid-cols-7 gap-2">
          {Array.from({ length: 35 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-16 md:h-20 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading profile"
      className="max-w-3xl robocon-hud-box robocon-hud-scan p-6 space-y-6"
    >
      <div className="flex items-center gap-5 border-b border-white/10 pb-5">
        <SkeletonBox accent className="h-20 w-20 shrink-0" />
        <div className="space-y-2 flex-1">
          <SkeletonBox className="h-6 w-48" />
          <SkeletonBox accent className="h-3.5 w-32" />
        </div>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="space-y-2">
            <SkeletonBox className="h-3 w-24" />
            <SkeletonBox className="h-10 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function AnalyticsSkeleton() {
  return (
    <div role="status" aria-label="Loading analytics" className="space-y-6">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-2">
            <SkeletonBox accent={idx === 0} className="h-3 w-24" />
            <SkeletonBox className="h-8 w-20" />
          </div>
        ))}
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
          <SkeletonBox accent className="h-4 w-40" />
          <SkeletonBox className="h-56 w-full" />
        </div>
        <div className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
          <SkeletonBox accent className="h-4 w-40" />
          <SkeletonBox className="h-56 w-full" />
        </div>
      </div>
    </div>
  );
}

export function AuthCardSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading authentication"
      className="min-h-screen bg-black text-white flex items-center justify-center px-6 py-12"
    >
      <div className="w-full max-w-md robocon-hud-box robocon-hud-scan p-8 space-y-6">
        <div className="flex flex-col items-center space-y-3">
          <SkeletonBox accent className="h-16 w-16" />
          <SkeletonBox className="h-6 w-44" />
          <SkeletonBox className="h-3 w-56" />
        </div>
        <div className="space-y-4">
          <SkeletonBox className="h-11 w-full" />
          <SkeletonBox className="h-11 w-full" />
          <SkeletonBox accent className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}

export function ScannerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading scanner"
      className="min-h-screen bg-black text-white p-6 md:p-10 space-y-6"
    >
      <div className="max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <SkeletonBox accent className="h-7 w-48" />
          <SkeletonBox className="h-8 w-28" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="robocon-hud-box robocon-hud-scan p-5 space-y-4">
            <SkeletonBox className="aspect-square w-full" />
            <SkeletonBox accent className="h-10 w-full" />
          </div>
          <div className="robocon-hud-box robocon-hud-scan p-5 space-y-3">
            <SkeletonBox accent className="h-4 w-36" />
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonBox key={idx} className="h-11 w-full" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TaskSplitWorkspaceSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading tasks workspace"
      className="grid lg:grid-cols-12"
    >
      <div className="lg:col-span-5 border-b lg:border-b-0 lg:border-r border-white/10 divide-y divide-white/10 p-4 space-y-3">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <SkeletonBox className="h-4 w-2/3" />
              <SkeletonBox accent className="h-4 w-16" />
            </div>
            <div className="flex gap-2">
              <SkeletonBox className="h-4 w-20" />
              <SkeletonBox className="h-4 w-16" />
            </div>
            <SkeletonBox className="h-3 w-1/2" />
          </div>
        ))}
      </div>
      <div className="lg:col-span-7 p-6 space-y-5">
        <div className="space-y-2 border-b border-white/10 pb-4">
          <div className="flex items-center justify-between gap-3">
            <SkeletonBox accent className="h-4 w-28" />
            <SkeletonBox className="h-5 w-20" />
          </div>
          <SkeletonBox className="h-7 w-3/4" />
          <SkeletonBox className="h-3 w-1/2" />
        </div>
        <div className="space-y-2">
          <SkeletonBox className="h-3.5 w-full" />
          <SkeletonBox className="h-3.5 w-11/12" />
          <SkeletonBox className="h-3.5 w-4/5" />
        </div>
        <div className="robocon-hud-box p-4 space-y-3">
          <SkeletonBox accent className="h-3 w-36" />
          <SkeletonBox className="h-16 w-full" />
          <div className="flex gap-3">
            <SkeletonBox accent className="h-9 w-36" />
            <SkeletonBox className="h-9 w-32" />
          </div>
        </div>
      </div>
    </div>
  );
}

export function TaskAssignFormSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading task assignment form"
      className="p-5 sm:p-6 grid gap-6 lg:grid-cols-12"
    >
      <div className="lg:col-span-6 space-y-4">
        <div className="space-y-1.5">
          <SkeletonBox className="h-3 w-24" />
          <SkeletonBox className="h-10 w-full" />
        </div>
        <div className="space-y-1.5">
          <SkeletonBox className="h-3 w-40" />
          <SkeletonBox className="h-24 w-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <SkeletonBox className="h-14 w-full" />
          <SkeletonBox accent className="h-14 w-full" />
          <SkeletonBox className="h-14 w-full" />
        </div>
      </div>
      <div className="lg:col-span-6 flex flex-col justify-between space-y-3">
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBox className="h-3 w-32" />
            <SkeletonBox accent className="h-3 w-20" />
          </div>
          <div className="flex flex-wrap gap-1.5">
            {Array.from({ length: 5 }).map((_, idx) => (
              <SkeletonBox key={idx} accent={idx === 0} className="h-6 w-20" />
            ))}
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 border border-white/10 p-2">
            {Array.from({ length: 6 }).map((_, idx) => (
              <SkeletonBox key={idx} className="h-12 w-full" />
            ))}
          </div>
        </div>
        <SkeletonBox accent className="h-11 w-full" />
      </div>
    </div>
  );
}

export function DashboardAssignVerifySkeleton() {
  return (
    <div role="status" aria-label="Loading assign and verify tasks" className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
        <div className="space-y-2">
          <SkeletonBox accent className="h-3 w-24" />
          <SkeletonBox className="h-8 w-52" />
        </div>
        <SkeletonBox accent className="h-9 w-28" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <div key={idx} className="robocon-hud-box robocon-hud-scan p-4 space-y-3">
            <SkeletonBox accent={idx === 1} className="h-3 w-24" />
            <SkeletonBox className="h-8 w-16" />
          </div>
        ))}
      </div>

      <div className="border border-white/15 bg-black">
        <div className="border-b border-white/10 px-5 py-4 flex items-center justify-between">
          <SkeletonBox accent className="h-4 w-44" />
          <SkeletonBox className="h-7 w-24" />
        </div>
        <TaskAssignFormSkeleton />
      </div>

      <div className="border border-white/10 bg-black">
        <div className="border-b border-white/10 p-4 flex flex-wrap gap-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBox key={idx} accent={idx === 0} className="h-8 w-32" />
          ))}
        </div>
        <TaskSplitWorkspaceSkeleton />
      </div>
    </div>
  );
}

export function RecruitPortalSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading recruit portal"
      className="min-h-[100dvh] bg-neutral-950 text-white p-6 md:p-10"
    >
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-center justify-between border-b border-white/10 pb-4">
          <SkeletonBox accent className="h-8 w-52" />
          <SkeletonBox className="h-9 w-28" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <SkeletonBox className="h-28 w-full" />
          <SkeletonBox accent className="h-28 w-full" />
          <SkeletonBox className="h-28 w-full" />
        </div>
        <div className="robocon-hud-box robocon-hud-scan p-6 space-y-4">
          <SkeletonBox accent className="h-4 w-44" />
          {Array.from({ length: 4 }).map((_, idx) => (
            <SkeletonBox key={idx} className="h-14 w-full" />
          ))}
        </div>
      </div>
    </div>
  );
}
