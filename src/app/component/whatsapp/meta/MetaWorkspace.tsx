"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import MetaWhatsAppCampaigns from "@/app/component/whatsapp/meta/MetaWhatsappCampaign";
import MetaWhatsAppTemplates from "@/app/component/whatsapp/meta/MetaWhatsappTemplate";
import { API_ROUTES } from "@/constants/ApiRoute";

/* ────────────────────────────────────────────────────────────────────
- Meta workspace — everything the user sees AFTER Meta WhatsApp is connected.
- Self-contained on purpose: add Meta-only logic (inbox, templates,
- analytics…) here without touching the Baileys side.
- ──────────────────────────────────────────────────────────────────── */

export type MetaAccountDetails = {
    name: string;
    phone: string;
    profilePicture: string | null;
    qualityRating: string;
    adminId: string;
};

type WorkspaceTab = "overview" | "campaigns" | "templates" | "automations" | "settings";

type OverviewStats = {
    messagesSent: number;
    messagesSentTrend?: number; // % change
    delivered: number;
    deliveredRate: number; // %
    read?: number;
    readRate?: number; // %
    replies: number;
    replyRate: number; // %
    failed?: number;
    failedRate: number; // %
    contacts: number;
    contactsTrend?: number; // % change
};

type DailyActivityPoint = {
    date: string;
    label: string;
    sent: number;
    delivered: number;
    replies: number;
};

type RecentCampaign = {
    id: string;
    name: string;
    sent: number;
    delivered: number;
    deliveredRate: number;
    replies: number;
    replyRate: number;
    status: string;
    date: string;
};

type Props = {
    accountDetails: MetaAccountDetails;
    isDisconnecting: boolean;
    onDisconnect: () => void;
    /** Increment from the parent to jump to the Settings tab (e.g. "Channel Settings" button). */
    settingsSignal: number;
};

const fmt = (n: number) => n.toLocaleString("en-IN");

const cardCls =
    "rounded-2xl border border-[var(--color-primary-light)]/60 dark:border-[var(--color-childbgdark)] bg-white dark:bg-[var(--color-bgdark)]";

/* ── Icons ───────────────────────────────────────────────────────── */
type IconProps = { className?: string };

const StrokeIcon = ({ className = "", children }: IconProps & { children: ReactNode }) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        {children}
    </svg>
);

const MetaIcon = ({ className = "" }: IconProps) => (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
        <path d="M12 12c-1.8-2.6-3.6-4-5.5-4C4 8 2.5 9.8 2.5 12s1.5 4 4 4c1.9 0 3.7-1.4 5.5-4Zm0 0c1.8 2.6 3.6 4 5.5 4 2.5 0 4-1.8 4-4s-1.5-4-4-4c-1.9 0-3.7 1.4-5.5 4Z" />
    </svg>
);

const PowerIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M18.36 6.64a9 9 0 1 1-12.73 0" />
        <line x1="12" y1="2" x2="12" y2="12" />
    </StrokeIcon>
);

const RefreshIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M4 4v5h.582m15.356 2A8.001 8.001 0 0 0 4.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 0 1-15.357-2m15.357 2H15" />
    </StrokeIcon>
);

const SpinnerIcon = ({ className = "" }: IconProps) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" aria-hidden="true">
        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
    </svg>
);

const SendIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M22 2 11 13" />
        <path d="M22 2 15 22l-4-9-9-4 20-7Z" />
    </StrokeIcon>
);

const DoubleCheckIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M2 13l4 4L14 7" />
        <path d="M10 15l2 2L22 7" />
    </StrokeIcon>
);

const ReplyIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M9 14 4 9l5-5" />
        <path d="M4 9h10a6 6 0 0 1 6 6v3" />
    </StrokeIcon>
);

const UsersIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
    </StrokeIcon>
);

const PlusIcon = ({ className = "" }: IconProps) => (
    <StrokeIcon className={className}>
        <path d="M12 5v14M5 12h14" />
    </StrokeIcon>
);

/* ── Overview pieces ─────────────────────────────────────────────── */
const StatCard = ({
    label,
    value,
    badge,
    badgeTone = "green",
    icon,
    tint,
    iconCls,
    loading,
}: {
    label: string;
    value: string;
    badge?: string;
    badgeTone?: "green" | "red";
    icon: ReactNode;
    tint: string;
    iconCls: string;
    loading?: boolean;
}) => (
    <div className={`flex items-center gap-3 rounded-2xl border p-4 transition-shadow hover:shadow-sm dark:bg-[var(--color-childbgdark)] dark:border-transparent ${tint}`}>
        <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white shadow-xs dark:bg-[var(--color-bgdark)] ${iconCls}`}>{icon}</div>
        <div className="min-w-0 flex-1">
            <p className="text-[11px] font-medium text-gray-500 dark:text-[var(--color-txtlight)]/60">{label}</p>
            {loading ? (
                <div className="mt-1 h-6 w-16 animate-pulse rounded bg-gray-200/80 dark:bg-gray-700" />
            ) : (
                <p className="text-xl font-extrabold text-gray-900 dark:text-[var(--color-txtlight)]">{value}</p>
            )}
        </div>
        {!loading && badge && (
            <span
                className={`self-end rounded-full px-2 py-0.5 text-[10px] font-bold ${
                    badgeTone === "red" ? "bg-red-100 text-red-700" : "bg-[#DCF8C6] text-[#075E54]"
                }`}
            >
                {badge}
            </span>
        )}
    </div>
);

const StatsRow = ({ stats, loading }: { stats: OverviewStats | null; loading: boolean }) => {
    const trend = (n?: number) => (n === undefined ? undefined : `${n >= 0 ? "↑ +" : "↓ "}${n}%`);
    return (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard
                label="Messages Sent"
                value={stats ? fmt(stats.messagesSent) : "0"}
                badge={stats ? trend(stats.messagesSentTrend) : undefined}
                badgeTone={stats && (stats.messagesSentTrend ?? 0) < 0 ? "red" : "green"}
                icon={<SendIcon className="h-5 w-5" />}
                tint="bg-[var(--color-primary-lighter)]/70 border-[var(--color-primary-light)]/60"
                iconCls="text-[var(--color-primary)]"
                loading={loading}
            />
            <StatCard
                label="Delivered"
                value={stats ? fmt(stats.delivered) : "0"}
                badge={stats ? `${stats.deliveredRate}%` : undefined}
                icon={<DoubleCheckIcon className="h-5 w-5" />}
                tint="bg-[#ECFDF3] border-[#CFF3DD]"
                iconCls="text-[#16A34A]"
                loading={loading}
            />
            <StatCard
                label="Replies"
                value={stats ? fmt(stats.replies) : "0"}
                badge={stats ? `${stats.replyRate}%` : undefined}
                icon={<ReplyIcon className="h-5 w-5" />}
                tint="bg-[#F5F0FF] border-[#E4DAFF]"
                iconCls="text-[#7C3AED]"
                loading={loading}
            />
            <StatCard
                label="Contacts"
                value={stats ? fmt(stats.contacts) : "0"}
                badge={stats ? trend(stats.contactsTrend) : undefined}
                badgeTone={stats && (stats.contactsTrend ?? 0) < 0 ? "red" : "green"}
                icon={<UsersIcon className="h-5 w-5" />}
                tint="bg-[#FFF6EA] border-[#FFE3BF]"
                iconCls="text-[#F59E0B]"
                loading={loading}
            />
        </div>
    );
};

const ActivityChart = ({ data, loading }: { data: DailyActivityPoint[]; loading: boolean }) => {
    const maxVal = Math.max(
        1,
        ...data.map((d) => Math.max(d.sent, d.delivered, d.replies))
    );

    return (
        <div className={`${cardCls} p-5 min-w-0`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                    <h3 className="text-sm font-bold text-gray-900 dark:text-[var(--color-txtlight)]">Message Activity (Last 7 Days)</h3>
                    <p className="text-[11px] text-gray-500 dark:text-[var(--color-txtlight)]/60">Daily outbound, delivered, and customer replies</p>
                </div>
                <div className="flex items-center gap-4 text-[11px] font-medium text-gray-600 dark:text-[var(--color-txtlight)]/70">
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#128C7E]" />
                        Sent
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#25D366]" />
                        Delivered
                    </span>
                    <span className="flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm bg-[#8B5CF6]" />
                        Replies
                    </span>
                </div>
            </div>

            {loading ? (
                <div className="mt-6 flex h-44 items-end justify-between gap-3">
                    {Array.from({ length: 7 }).map((_, i) => (
                        <div key={i} className="flex-1 h-full flex items-end justify-center gap-1">
                            <div className="w-3 h-1/2 animate-pulse rounded-t bg-gray-200 dark:bg-gray-700" />
                            <div className="w-3 h-1/3 animate-pulse rounded-t bg-gray-200 dark:bg-gray-700" />
                        </div>
                    ))}
                </div>
            ) : (
                <div className="mt-6 flex h-44 items-end justify-between gap-2 sm:gap-4 border-b border-gray-100 dark:border-[var(--color-childbgdark)] pb-2">
                    {data.map((d) => {
                        const sentH = Math.max(d.sent > 0 ? 6 : 2, Math.round((d.sent / maxVal) * 100));
                        const delH = Math.max(d.delivered > 0 ? 6 : 2, Math.round((d.delivered / maxVal) * 100));
                        const repH = Math.max(d.replies > 0 ? 6 : 2, Math.round((d.replies / maxVal) * 100));

                        return (
                            <div key={d.date} className="group flex flex-1 flex-col items-center gap-2 h-full">
                                <div className="relative flex w-full flex-1 items-end justify-center gap-1 sm:gap-1.5">
                                    {/* Tooltip on hover */}
                                    <div className="pointer-events-none absolute -top-10 left-1/2 z-10 hidden -translate-x-1/2 whitespace-nowrap rounded-lg bg-gray-900 px-2.5 py-1 text-[10px] font-medium text-white shadow-lg group-hover:block">
                                        Sent: {d.sent} · Del: {d.delivered} · Rep: {d.replies}
                                    </div>
                                    <div
                                        style={{ height: `${sentH}%` }}
                                        className="w-2.5 sm:w-3.5 rounded-t-md bg-[#128C7E] transition-all duration-300 group-hover:opacity-90"
                                    />
                                    <div
                                        style={{ height: `${delH}%` }}
                                        className="w-2.5 sm:w-3.5 rounded-t-md bg-[#25D366] transition-all duration-300 group-hover:opacity-90"
                                    />
                                    <div
                                        style={{ height: `${repH}%` }}
                                        className="w-2.5 sm:w-3.5 rounded-t-md bg-[#8B5CF6] transition-all duration-300 group-hover:opacity-90"
                                    />
                                </div>
                                <span className="text-[11px] font-medium text-gray-500 dark:text-[var(--color-txtlight)]/60">{d.label}</span>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

const RecentCampaigns = ({ campaigns, loading }: { campaigns: RecentCampaign[]; loading: boolean }) => (
    <div className={`${cardCls} p-5 min-w-0`}>
        <h3 className="text-sm font-bold text-gray-900 dark:text-[var(--color-txtlight)]">Recent Campaigns</h3>
        <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[620px] text-left text-xs">
                <thead>
                    <tr className="bg-[var(--color-primary-lighter)]/50 dark:bg-[var(--color-childbgdark)] text-gray-600 dark:text-[var(--color-txtlight)]/70">
                        {["Campaign Name", "Channel", "Sent", "Delivered", "Replies", "Status", "Date"].map((h) => (
                            <th key={h} className="px-3 py-2.5 font-semibold first:rounded-l-lg last:rounded-r-lg">
                                {h}
                            </th>
                        ))}
                    </tr>
                </thead>
                <tbody className="text-gray-800 dark:text-[var(--color-txtlight)]">
                    {loading ? (
                        Array.from({ length: 3 }).map((_, i) => (
                            <tr key={i} className="border-b border-gray-100 dark:border-[var(--color-childbgdark)]">
                                <td colSpan={7} className="px-3 py-3">
                                    <div className="h-5 w-full animate-pulse rounded bg-gray-100 dark:bg-gray-800" />
                                </td>
                            </tr>
                        ))
                    ) : campaigns.length === 0 ? (
                        <tr>
                            <td colSpan={7} className="px-3 py-10 text-center text-gray-400">
                                No campaigns yet — create your first campaign to see it here.
                            </td>
                        </tr>
                    ) : (
                        campaigns.map((c) => {
                            const statusCls =
                                c.status === "COMPLETED"
                                    ? "bg-[#DCF8C6] text-[#075E54]"
                                    : c.status === "DRAFT"
                                    ? "bg-amber-100 text-amber-700"
                                    : "bg-blue-100 text-blue-700";

                            return (
                                <tr key={c.id} className="border-b border-gray-100 dark:border-[var(--color-childbgdark)] last:border-0 hover:bg-gray-50/70 dark:hover:bg-[var(--color-childbgdark)]/40">
                                    <td className="px-3 py-3 font-semibold">{c.name}</td>
                                    <td className="px-3 py-3">
                                        <span className="flex items-center gap-1.5">
                                            <MetaIcon className="h-4 w-4 text-[var(--color-primary)]" />
                                            Meta
                                        </span>
                                    </td>
                                    <td className="px-3 py-3">{fmt(c.sent)}</td>
                                    <td className="px-3 py-3">
                                        {fmt(c.delivered)} <span className="text-gray-400">({c.deliveredRate}%)</span>
                                    </td>
                                    <td className="px-3 py-3">
                                        {fmt(c.replies)} <span className="text-gray-400">({c.replyRate}%)</span>
                                    </td>
                                    <td className="px-3 py-3">
                                        <span className={`rounded-md px-2 py-0.5 text-[10px] font-semibold uppercase ${statusCls}`}>
                                            {c.status}
                                        </span>
                                    </td>
                                    <td className="px-3 py-3 whitespace-nowrap text-gray-500">{c.date}</td>
                                </tr>
                            );
                        })
                    )}
                </tbody>
            </table>
        </div>
    </div>
);

const ChannelUsage = ({ stats, loading }: { stats: OverviewStats | null; loading: boolean }) => {
    const R = 46;
    const C = 2 * Math.PI * R;
    const parts = stats
        ? [
              { label: "Delivered", value: stats.deliveredRate, color: "#16A34A", dot: "bg-[#16A34A]" },
              { label: "Replied", value: stats.replyRate, color: "#8B5CF6", dot: "bg-[#8B5CF6]" },
              { label: "Failed", value: stats.failedRate, color: "#EF4444", dot: "bg-red-500" },
          ]
        : [];
    const total = parts.reduce((sum, p) => sum + p.value, 0) || 1;
    let offset = 0;

    return (
        <div className={`${cardCls} p-5`}>
            <h3 className="text-sm font-bold text-gray-900 dark:text-[var(--color-txtlight)]">Channel Performance</h3>
            <p className="text-[11px] text-gray-500 dark:text-[var(--color-txtlight)]/60">Overall delivery, reply & failure rates</p>

            <div className="mt-4 flex items-center gap-5">
                <div className="relative h-[120px] w-[120px] shrink-0">
                    <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
                        <circle cx="60" cy="60" r={R} fill="none" stroke="#E5E7EB" strokeWidth="12" className="dark:opacity-20" />
                        {!loading &&
                            parts.map((p) => {
                                const len = (p.value / total) * C;
                                const el = (
                                    <circle
                                        key={p.label}
                                        cx="60"
                                        cy="60"
                                        r={R}
                                        fill="none"
                                        stroke={p.color}
                                        strokeWidth="12"
                                        strokeDasharray={`${len} ${C - len}`}
                                        strokeDashoffset={-offset}
                                    />
                                );
                                offset += len;
                                return el;
                            })}
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                        <p className="text-base font-extrabold text-gray-900 dark:text-[var(--color-txtlight)]">
                            {loading ? "…" : stats ? fmt(stats.messagesSent) : "0"}
                        </p>
                        <p className="text-[9px] text-gray-500">Total Sent</p>
                    </div>
                </div>

                <ul className="flex-1 space-y-2.5 text-xs text-gray-700 dark:text-[var(--color-txtlight)]/80">
                    {(parts.length
                        ? parts
                        : [
                              { label: "Delivered", value: null, dot: "bg-[#16A34A]" },
                              { label: "Replied", value: null, dot: "bg-[#8B5CF6]" },
                              { label: "Failed", value: null, dot: "bg-red-500" },
                          ]
                    ).map((p) => (
                        <li key={p.label} className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2">
                                <span className={`h-2 w-2 rounded-full ${p.dot}`} />
                                {p.label}
                            </span>
                            <b>{loading || p.value === null ? "—" : `${p.value}%`}</b>
                        </li>
                    ))}
                </ul>
            </div>
        </div>
    );
};

/* ── Placeholders + settings ─────────────────────────────────────── */
const EmptyState = ({ title, text }: { title: string; text: string }) => (
    <div className={`${cardCls} flex flex-col items-center justify-center px-6 py-16 text-center`}>
        <p className="text-sm font-bold text-gray-900 dark:text-[var(--color-txtlight)]">{title}</p>
        <p className="mt-1 max-w-sm text-xs text-gray-500 dark:text-[var(--color-txtlight)]/60">{text}</p>
    </div>
);

const SettingsPanel = ({
    accountDetails,
    isDisconnecting,
    onDisconnect,
}: {
    accountDetails: MetaAccountDetails;
    isDisconnecting: boolean;
    onDisconnect: () => void;
}) => {
    const { name, phone, profilePicture, qualityRating } = accountDetails;

    return (
        <div className={`${cardCls} p-6 space-y-6 max-w-2xl`}>
            <div className="flex items-center gap-4">
                {profilePicture ? (
                    <img src={profilePicture} alt={name} className="h-14 w-14 rounded-full object-cover shadow-sm shrink-0 ring-2 ring-[#25D366]" />
                ) : (
                    <div className="h-14 w-14 bg-gradient-to-br from-[#25D366] to-[#128C7E] rounded-full flex items-center justify-center text-white font-bold text-lg uppercase shrink-0">
                        {name.charAt(0)}
                    </div>
                )}
                <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                        <p className="text-base font-bold text-gray-900 dark:text-[var(--color-txtlight)] truncate">{name}</p>
                        <span
                            className={`rounded-md px-2 py-0.5 text-[10px] font-bold uppercase ${
                                qualityRating === "GREEN"
                                    ? "bg-green-100 text-green-700"
                                    : qualityRating === "YELLOW"
                                      ? "bg-yellow-100 text-yellow-700"
                                      : "bg-red-100 text-red-700"
                            }`}
                        >
                            Quality: {qualityRating}
                        </span>
                    </div>
                    <p className="mt-1 flex items-center gap-2 text-xs text-gray-500">
                        <span className="h-2 w-2 rounded-full bg-[#25D366]" />
                        {phone}
                    </p>
                </div>
            </div>

            <div className="rounded-xl border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/5 p-4">
                <p className="text-sm font-semibold text-gray-900 dark:text-[var(--color-txtlight)]">Disconnect this channel</p>
                <p className="mt-1 text-xs text-gray-500 dark:text-[var(--color-txtlight)]/60">
                    This will stop all incoming messages and broadcasts from the official WhatsApp connection.
                </p>
                <button
                    onClick={onDisconnect}
                    disabled={isDisconnecting}
                    className="mt-3 flex items-center gap-2 rounded-xl border border-[var(--color-destructive)]/30 bg-[var(--color-destructive)]/10 px-4 py-2.5 text-xs font-semibold text-[var(--color-destructive)] hover:bg-[var(--color-destructive)]/20 disabled:opacity-50 cursor-pointer"
                >
                    {isDisconnecting ? <SpinnerIcon className="h-3.5 w-3.5 animate-spin" /> : <PowerIcon className="h-3.5 w-3.5" />}
                    {isDisconnecting ? "Disconnecting..." : "Disconnect Account"}
                </button>
            </div>
        </div>
    );
};

/* ── Workspace ───────────────────────────────────────────────────── */
const TABS: { id: WorkspaceTab; label: string }[] = [
    { id: "overview", label: "Overview" },
    { id: "campaigns", label: "Campaigns" },
    { id: "templates", label: "Templates" },
    { id: "automations", label: "Automations" },
    { id: "settings", label: "Settings" },
];

export default function MetaWorkspace({ accountDetails, isDisconnecting, onDisconnect, settingsSignal }: Props) {
    const [tab, setTab] = useState<WorkspaceTab>("overview");

    // Overview data state
    const [stats, setStats] = useState<OverviewStats | null>(null);
    const [dailyActivity, setDailyActivity] = useState<DailyActivityPoint[]>([]);
    const [campaigns, setCampaigns] = useState<RecentCampaign[]>([]);
    const [overviewLoading, setOverviewLoading] = useState(true);

    // Jump to Settings when the parent bumps the signal (ignore the value we mounted with)
    const lastSignal = useRef(settingsSignal);
    useEffect(() => {
        if (settingsSignal !== lastSignal.current) {
            lastSignal.current = settingsSignal;
            setTab("settings");
        }
    }, [settingsSignal]);

    const loadOverview = useCallback(async () => {
        setOverviewLoading(true);
        try {
            const res = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.META_OVERVIEW_STATS, {
                credentials: "include",
            });
            const data = await res.json();
            if (data.success) {
                setStats(data.stats);
                setDailyActivity(data.dailyActivity || []);
                setCampaigns(data.recentCampaigns || []);
            }
        } catch (err) {
            console.error("Failed to load Meta overview stats:", err);
        } finally {
            setOverviewLoading(false);
        }
    }, []);

    useEffect(() => {
        if (tab === "overview") {
            loadOverview();
        }
    }, [tab, loadOverview]);

    return (
        <div className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap gap-1">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            onClick={() => setTab(t.id)}
                            className={`rounded-lg px-4 py-2 text-sm font-semibold transition-all cursor-pointer ${
                                tab === t.id
                                    ? "bg-[#E7F7EE] text-[#128C7E] dark:bg-[#128C7E]/20 dark:text-[#25D366]"
                                    : "text-gray-600 hover:bg-[var(--color-primary-lighter)]/60 dark:text-[var(--color-txtlight)]/70 dark:hover:bg-[var(--color-childbgdark)]"
                            }`}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    {tab === "overview" && (
                        <button
                            onClick={loadOverview}
                            disabled={overviewLoading}
                            title="Refresh overview stats"
                            className="rounded-xl border border-gray-200 dark:border-[var(--color-childbgdark)] bg-white dark:bg-[var(--color-bgdark)] p-2.5 text-gray-500 hover:text-gray-900 dark:hover:text-white transition cursor-pointer disabled:opacity-50"
                        >
                            <RefreshIcon className={`h-4 w-4 ${overviewLoading ? "animate-spin" : ""}`} />
                        </button>
                    )}
                    <button
                        onClick={() => setTab("campaigns")}
                        className="flex items-center gap-2 rounded-xl bg-[#128C7E] hover:bg-[#0F7A6E] px-5 py-2.5 text-sm font-semibold text-white shadow-md shadow-[#128C7E]/25 transition-all cursor-pointer"
                    >
                        <PlusIcon className="h-4 w-4" />
                        Create Campaign
                    </button>
                </div>
            </div>

            {tab === "overview" && (
                <div className="space-y-5">
                    <StatsRow stats={stats} loading={overviewLoading} />
                    <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-5 items-start">
                        <ActivityChart data={dailyActivity} loading={overviewLoading} />
                        <ChannelUsage stats={stats} loading={overviewLoading} />
                    </div>
                    <RecentCampaigns campaigns={campaigns} loading={overviewLoading} />
                </div>
            )}

            {tab === "campaigns" && (
                <div className={`${cardCls} h-[70vh] min-h-[520px] overflow-hidden flex flex-col`}>
                    <MetaWhatsAppCampaigns adminId={accountDetails.adminId} />
                </div>
            )}

            {tab === "templates" && (
                <div className={`${cardCls} min-h-[520px] flex flex-col`}>
                    <MetaWhatsAppTemplates adminId={accountDetails.adminId} />
                </div>
            )}

            {tab === "automations" && <EmptyState title="Automations coming soon" text="Automated follow-ups and triggers will show up here." />}

            {tab === "settings" && (
                <SettingsPanel accountDetails={accountDetails} isDisconnecting={isDisconnecting} onDisconnect={onDisconnect} />
            )}
        </div>
    );
}