"use client";

import { useRequireRole } from "@/hooks/use-require-role";
import CalendarWidget from "@/components/calendar/CalendarWidget";
import { CalendarSkeleton } from "@/components/ui/RoboconSkeleton";

export default function CalendarPage() {
    const ready = useRequireRole(["member", "lead", "admin"]);
    if (!ready) return <CalendarSkeleton />;

    return <CalendarWidget />;
}
