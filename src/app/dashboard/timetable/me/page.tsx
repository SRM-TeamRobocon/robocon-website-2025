"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import toast from "react-hot-toast";
import { ArrowLeft, CalendarClock, Save } from "lucide-react";
import { useRequireRole } from "@/hooks/use-require-role";
import TimetableGrid from "@/components/timetable/TimetableGrid";
import { DEFAULT_CAMPUS, emptySchedule, type TimetableSchedule } from "@/lib/timetable";
import { TableSkeleton } from "@/components/ui/RoboconSkeleton";

export default function MyTimetablePage() {
    const ready = useRequireRole(["member", "lead", "admin"]);
    const [schedule, setSchedule] = useState<TimetableSchedule>(emptySchedule());
    const [campus, setCampus] = useState<string>(DEFAULT_CAMPUS);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [updatedAt, setUpdatedAt] = useState<string | null>(null);

    useEffect(() => {
        if (!ready) return;
        fetch("/api/member/timetable")
            .then((res) => res.json())
            .then((data) => {
                if (data.success) {
                    setSchedule(data.schedule);
                    setCampus(data.campus || DEFAULT_CAMPUS);
                    setUpdatedAt(data.updatedAt);
                }
            })
            .catch(() => {})
            .finally(() => setLoading(false));
    }, [ready]);

    const handleChange = (day: string, slotIndex: number, value: string) => {
        setSchedule((prev) => {
            const next = { ...prev, [day]: [...(prev[day] || [])] };
            next[day][slotIndex] = value;
            return next;
        });
    };

    const save = async () => {
        setSaving(true);
        try {
            const res = await fetch("/api/member/timetable", {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ schedule, campus }),
            });
            const data = await res.json();
            if (res.ok && data.success) {
                toast.success("Timetable saved");
                setUpdatedAt(new Date().toISOString());
            } else {
                toast.error(data.error || "Could not save timetable");
            }
        } catch {
            toast.error("An unexpected error occurred");
        } finally {
            setSaving(false);
        }
    };

    if (!ready) return <TableSkeleton rows={7} cols={6} />;

    return (
        <div className="space-y-6">
            <Link
                href="/dashboard/timetable"
                className="inline-flex items-center gap-1.5 text-sm text-gray-400 transition hover:text-white"
            >
                <ArrowLeft className="h-4 w-4" /> Back to Timetable
            </Link>

            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="min-w-0">
                    <h1 className="flex items-center gap-3 text-2xl font-black tracking-tight text-white sm:text-3xl">
                        <CalendarClock className="h-6 w-6 shrink-0 text-red sm:h-7 sm:w-7" />
                        My Timetable
                    </h1>
                    <p className="mt-2 max-w-xl text-sm text-gray-400">
                        Set what each slot is for. Changes are visible to everyone in the dashboard as soon as you save.
                        {updatedAt && <> Last saved {new Date(updatedAt).toLocaleString()}.</>}
                    </p>
                </div>
                <button
                    onClick={save}
                    disabled={saving || loading}
                    className="group relative inline-flex w-fit shrink-0 items-center gap-1.5 overflow-hidden bg-gradient-to-r from-blue-600 to-blue-500 px-8 py-2.5 text-sm font-semibold text-white shadow-lg shadow-blue-500/20 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/40 active:translate-y-0 active:scale-[0.97] disabled:opacity-50"
                    style={{ clipPath: "polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)" }}
                >
                    <span
                        className="absolute inset-0 -translate-x-full transition-transform duration-200 ease-out group-hover:translate-x-0"
                        style={{
                            clipPath: "polygon(8% 0%, 100% 0%, 92% 100%, 0% 100%)",
                            backgroundColor: "#D4AF37",
                        }}
                    />
                    <span className="relative z-10 inline-flex items-center gap-1.5 transition-colors duration-200 group-hover:text-black">
                        <Save className="h-4 w-4" /> {saving ? "Saving..." : "Save"}
                    </span>
                </button>
            </div>

            {loading ? (
                <TableSkeleton rows={7} cols={6} />
            ) : (
                <TimetableGrid schedule={schedule} campus={campus} editable onChange={handleChange} onCampusChange={setCampus} />
            )}
        </div>
    );
}
