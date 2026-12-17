"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import dynamic from "next/dynamic";
import { Download } from "lucide-react";
import { generateBadgeImage } from "@/components/recruit/generateBadgeImage";
import AuthNav from "@/components/AuthNav";
import EmailVerifyBanner from "@/components/recruit/EmailVerifyBanner";
import FaqSection from "@/components/recruit/FaqSection";
import SocialSection from "@/components/recruit/SocialSection";
import TicketsSection from "@/components/recruit/TicketsSection";
import ChatWidget from "@/components/recruit/ChatWidget";
import { travelMethodLabel } from "@/lib/travel-method";
import { genderLabel } from "@/lib/gender";
import { recruitFetch } from "@/lib/recruit-fetch-client";
import { SkeletonBox } from "@/components/ui/RoboconSkeleton";

const LanyardBadge = dynamic(() => import("@/components/recruit/LanyardBadge"), { ssr: false });

const CARD_OUTER = "border-2 border-red bg-white p-6 md:p-8";
const CARD_INNER = "h-full w-full overflow-hidden";

type DomainStatus = { sub_domain: string; status: string };

type RecruitProfile = {
    name: string;
    srm_email: string;
    srm_email_verified: boolean;
    reg_no: string;
    year: string;
    gender?: string | null;
    department: string;
    course: string;
    phone?: string | null;
    is_hosteller?: boolean;
    hostel_block?: string | null;
    hostel_room?: string | null;
    portfolio_url?: string | null;
    is_selected: boolean;
};

type TrainingInfo = {
    started: boolean;
    attended: number;
    total: number;
    percentage: number | null;
};

type InterviewInfo = {
    panel_label: string;
    token_number: number;
    status: "waiting" | "called" | "deferred";
    waiting_ahead: number;
};

import { subDomainLabel, subDomainSubsystem } from "@/lib/recruit-domains";

// Hidden for now - flip back on when attendance is ready to be shown to recruits.
const SHOW_TRAINING_ATTENDANCE = false;

// Keep status badges readable on the light dashboard cards while preserving their meanings.
function statusBadgeClass(label: string): string {
    if (label.startsWith("RUNTIME")) return "text-[#D4AF37] border-[#D4AF37] bg-[#D4AF37]/10";
    switch (label) {
        case "POWER ON":
            return "text-black/50 border-black/20 bg-black/5";
        case "SYSTEM CHECK: PASS":
            return "text-blue-700 border-blue-600 bg-blue-50";
        case "CALIBRATION":
            return "text-purple-700 border-purple-600 bg-purple-50";
        case "DEPLOYED":
            return "text-white border-emerald-600 bg-emerald-600";
        default:
            return "text-black/50 border-black/20 bg-black/5";
    }
}

export default function RecruitDashboardPage() {
    const router = useRouter();

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [profile, setProfile] = useState<RecruitProfile | null>(null);
    const [domains, setDomains] = useState<DomainStatus[]>([]);
    const [training, setTraining] = useState<TrainingInfo | null>(null);
    const [interview, setInterview] = useState<InterviewInfo | null>(null);
    const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
    const [badgeImage, setBadgeImage] = useState<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        (async () => {
            try {
                // recruitFetch, not raw fetch: a transient 401 here used to bounce the recruit
                // straight to /recruit/login on page load. It now only reports 401 once a
                // session probe has confirmed the session is actually gone.
                const [meRes, qrRes] = await Promise.all([
                    recruitFetch("/api/recruit/me"),
                    fetch("/api/recruit/qr"),
                ]);
                const meJson = await meRes.json();
                const qrJson = await qrRes.json();

                if (cancelled) return;

                if (!meRes.ok || !meJson.success) {
                    if (meRes.status === 401) {
                        router.replace("/recruit/login");
                        return;
                    }
                    setError(meJson.error || "Failed to load your status.");
                } else {
                    setProfile(meJson.recruit);
                    setDomains(meJson.domains ?? []);
                    setTraining(meJson.training ?? null);
                    setInterview(meJson.interview ?? null);
                }

                if (qrRes.ok && qrJson.success) {
                    setQrDataUrl(qrJson.qr_data_url);
                }
            } catch {
                if (!cancelled) setError("Network error while loading your status.");
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [router]);

    // Compose the ID-badge image (logo + name + QR) for the Lanyard's card face once
    // both the profile and QR code are loaded.
    useEffect(() => {
        if (!profile || !qrDataUrl) return;
        let cancelled = false;
        generateBadgeImage({
            name: profile.name,
            regNo: profile.reg_no,
            qrDataUrl,
            logoSrc: "/LOGO.png",
        })
            .then((dataUrl) => {
                if (!cancelled) setBadgeImage(dataUrl);
            })
            .catch(() => {
                // Non-essential - the plain QR image below still works fine without the badge.
            });
        return () => {
            cancelled = true;
        };
    }, [profile, qrDataUrl]);

    // Live queue position polling. Only runs while the recruit currently has an active
    // (waiting/called) interview token - once a poll comes back with `interview: null`
    // (resolved to done/no_show, or never had one), this effect's dependency drops out and
    // the interval is cleared, so it's naturally self-limiting rather than polling forever.
    const isInterviewActive = interview?.status === "waiting" || interview?.status === "called";
    useEffect(() => {
        if (!isInterviewActive) return;

        const interval = setInterval(async () => {
            try {
                const res = await fetch("/api/recruit/me");
                const json = await res.json();
                if (res.ok && json.success) {
                    setInterview(json.interview ?? null);
                }
            } catch {
                // Transient network error - just wait for the next tick.
            }
        }, 10000);

        return () => clearInterval(interval);
    }, [isInterviewActive]);

    if (loading) {
        return (
            <div role="status" aria-label="Loading recruit dashboard" className="min-h-screen bg-neutral-950 text-white px-4 py-8 md:py-12">
                <div className="mx-auto w-full max-w-3xl space-y-6">
                    <div className="robocon-hud-box robocon-hud-scan p-6 space-y-4">
                        <SkeletonBox accent className="h-3 w-28" />
                        <SkeletonBox className="h-8 w-56" />
                        <SkeletonBox className="h-44 w-full" />
                    </div>
                    <div className="robocon-hud-box robocon-hud-scan p-6 space-y-3">
                        <SkeletonBox accent className="h-3 w-32" />
                        <SkeletonBox className="h-12 w-full" />
                        <SkeletonBox className="h-12 w-full" />
                    </div>
                </div>
            </div>
        );
    }

    return (
        <div className="min-h-screen overflow-x-hidden bg-white px-4 py-8 md:py-12">
            <div className="mx-auto w-full max-w-3xl">
                <AuthNav variant="sharp" />
            </div>
            <div className="mx-auto w-full max-w-3xl space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <div className="min-w-0">
                        <p className="font-mono text-xs uppercase tracking-widest text-red font-bold">Recruit Terminal</p>
                        <h1 className="break-words text-2xl font-black tracking-tight text-black md:text-3xl">Status Dashboard</h1>
                    </div>
                    <Link
                        href="/recruit/logout"
                        className="group inline-block shrink-0 border-2 border-red bg-white px-4 py-2 transition-all active:scale-[0.97] hover:bg-red"
                    >
                        <span
                            className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-black transition-all group-hover:text-white"
                        >
                            Logout
                        </span>
                    </Link>
                </div>

                {error && (
                    <div className="border-2 border-red/30 bg-red/5 p-4 text-sm text-red font-bold text-center">
                        {error}
                    </div>
                )}

                {profile && (
                    <EmailVerifyBanner
                        srmEmail={profile.srm_email}
                        verified={profile.srm_email_verified}
                        onVerified={() => setProfile((p) => (p ? { ...p, srm_email_verified: true } : p))}
                    />
                )}

                {profile && (
                    <div className={CARD_OUTER}>
                    <div className={CARD_INNER}>
                        <p className="font-mono text-xs uppercase tracking-widest text-black/40 mb-1">// profile</p>
                        <h2 className="mb-4 break-words text-xl font-bold text-black">{profile.name}</h2>
                        <div className="grid grid-cols-1 gap-4 font-mono text-sm sm:grid-cols-2 md:grid-cols-3">
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">SRM Email</p>
                                <p className="text-black/80 break-all">{profile.srm_email}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Reg No</p>
                                <p className="break-all text-black/80">{profile.reg_no}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Year</p>
                                <p className="text-black/80">{profile.year}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Gender</p>
                                <p className="text-black/80">{genderLabel(profile.gender)}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Department</p>
                                <p className="break-words text-black/80">{profile.department}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Course</p>
                                <p className="break-words text-black/80">{profile.course}</p>
                            </div>
                            <div className="min-w-0">
                                <p className="text-black/40 text-xs uppercase tracking-widest">Stay</p>
                                <p className="break-words text-black/80">
                                    {profile.is_hosteller
                                        ? [profile.hostel_block, profile.hostel_room].filter(Boolean).join(" · ")
                                        : "Day Scholar"}
                                </p>
                            </div>
                            {profile.portfolio_url && (
                                <div className="min-w-0">
                                    <p className="text-black/40 text-xs uppercase tracking-widest">LinkedIn</p>
                                    <a
                                        href={profile.portfolio_url}
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        className="text-red hover:text-red/80 break-all"
                                    >
                                        {profile.portfolio_url}
                                    </a>
                                </div>
                            )}
                        </div>
                    </div>
                    </div>
                )}

                {badgeImage && (
                    <div className="p-6 md:p-8 w-full flex flex-col items-center justify-center">
                        <LanyardBadge badgeImage={badgeImage} />
                        <div className="text-center mt-4 pb-8">
                            <a
                                href={badgeImage}
                                download={`robocon-recruit-tag-${profile?.reg_no ?? "id"}.png`}
                                className="group relative inline-flex items-center gap-2 overflow-hidden bg-red px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-red/30 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xl hover:shadow-red/40 active:translate-y-0 active:scale-[0.97]"
                            >
                                <span
                                    className="absolute inset-0 -translate-x-full transition-transform duration-200 ease-out group-hover:translate-x-0"
                                    style={{
                                        backgroundColor: "#D4AF37",
                                    }}
                                />
                                <Download className="relative w-4 h-4 transition-colors duration-200 group-hover:text-black" />
                                <span className="relative transition-colors duration-200 group-hover:text-black">
                                    Download QR
                                </span>
                            </a>
                        </div>
                    </div>
                )}

                <div className={CARD_OUTER}>
                <div className={CARD_INNER}>
                    <p className="font-mono text-xs uppercase tracking-widest text-black/40 mb-4">// pipeline status</p>
                    <div className="space-y-3">
                        {domains.length === 0 && (
                            <p className="text-sm text-black/40 font-mono">No domain selections found.</p>
                        )}
                        {domains.map((d) => (
                            <div
                                key={d.sub_domain}
                                className="flex min-w-0 flex-col items-start gap-2 border border-black/15 bg-black/[0.03] px-4 py-3 sm:flex-row sm:items-center sm:justify-between"
                            >
                                <span className="min-w-0 break-words font-mono text-sm font-bold text-black/80">
                                    <span className="text-black/40 text-xs">{subDomainSubsystem(d.sub_domain)} · </span>
                                    {subDomainLabel(d.sub_domain)}
                                </span>
                            </div>
                        ))}
                    </div>

                </div>
                </div>

                <SocialSection />
                <FaqSection />
                <TicketsSection currentDomains={domains.map((d) => d.sub_domain)} />
            </div>

            <ChatWidget theme="light" />
        </div>
    );
}
