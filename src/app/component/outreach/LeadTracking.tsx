"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import toast from "react-hot-toast";
import { getLeadChannelStats, getChannelLogs } from "@/store/masters/channeltracking/leadTracking";
import ObjectSelect from "@/app/component/ObjectSelect";
import { getCampaign } from "@/store/masters/campaign/campaign";
import { getTypesByCampaign } from "@/store/masters/types/types";
import { getSubtypeByCampaignAndType } from "@/store/masters/subtype/subtype";
import { getCity } from "@/store/masters/city/city";
import { getLocationByCity } from "@/store/masters/location/location";
import { getsubLocationByCityLoc } from "@/store/masters/sublocation/sublocation";
import CustomerViewDialog from "@/app/component/popups/CustomerviewDialog";

export type ChannelKey = "email" | "whatsapp_baileys" | "whatsapp_meta" | "ai_calling";
type ChannelStat = { sent: number; failed: number; lastAt: string | null };
export type LeadChannels = Partial<Record<ChannelKey, ChannelStat>>;
export type ChannelSummary = {
    channel: ChannelKey; label: string; sent: number; failed: number;
    leadsReached: number; last7d: number; lastAt: string | null; withoutLead: number;
};

/* ───────────── icons (inline, no extra dependency) ───────────── */
const PATHS = {
    mail: "M3 8l9 6 9-6M5 5h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2z",
    chat: "M8 10h.01M12 10h.01M16 10h.01M21 12c0 4.418-4.03 8-9 8a9.86 9.86 0 01-4-.83L3 20l1.4-3.7C3.5 15.1 3 13.6 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z",
    shield: "M9 12l2 2 4-4m5.6-3A12 12 0 0112 2.9 12 12 0 013.4 6 12 12 0 003 9c0 5.6 3.8 10.3 9 12 5.2-1.7 9-6.4 9-12 0-1-.1-2-.4-3z",
    phone: "M3 5a2 2 0 012-2h3.28a1 1 0 01.95.68l1.5 4.5a1 1 0 01-.5 1.2l-2.26 1.13a11 11 0 005.52 5.52l1.13-2.26a1 1 0 011.2-.5l4.5 1.5a1 1 0 01.68.95V19a2 2 0 01-2 2h-1C9.72 21 3 14.28 3 6V5z",
    check: "M5 13l4 4L19 7",
    close: "M6 18L18 6M6 6l12 12",
    chart: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
    refresh: "M4 4v5h.58m15.36 2A8 8 0 004.58 9m0 0H9m11 11v-5h-.58m0 0a8 8 0 01-15.36-2m15.36 2H15",
    copy: "M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z",
    search: "M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z",
    left: "M15 19l-7-7 7-7",
    right: "M9 5l7 7-7 7",
    eye: "M15 12a3 3 0 11-6 0 3 3 0 016 0z M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z",
};
const Icon = ({ d, className = "h-4 w-4" }: { d: string; className?: string }) => (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={d} />
    </svg>
);

/* ───────────── channel look & feel (full class names so Tailwind keeps them) ───────────── */
type Meta = { label: string; short: string; icon: string; badge: string; chipOn: string; chipHover: string; iconWrap: string; bar: string };
export const CHANNEL_META: Record<ChannelKey, Meta> = {
    email: {
        label: "Email", short: "Email", icon: PATHS.mail,
        badge: "border-sky-200 bg-sky-50 text-sky-800",
        chipOn: "border-sky-600 bg-sky-600 text-white", chipHover: "hover:border-sky-300 hover:bg-sky-50",
        iconWrap: "bg-sky-100 text-sky-700", bar: "bg-sky-500",
    },
    whatsapp_baileys: {
        label: "WhatsApp", short: "WA", icon: PATHS.chat,
        badge: "border-emerald-200 bg-emerald-50 text-emerald-800",
        chipOn: "border-emerald-600 bg-emerald-600 text-white", chipHover: "hover:border-emerald-300 hover:bg-emerald-50",
        iconWrap: "bg-emerald-100 text-emerald-700", bar: "bg-emerald-500",
    },
    whatsapp_meta: {
        label: "WhatsApp Official", short: "WA Official", icon: PATHS.shield,
        badge: "border-teal-200 bg-teal-50 text-teal-800",
        chipOn: "border-teal-600 bg-teal-600 text-white", chipHover: "hover:border-teal-300 hover:bg-teal-50",
        iconWrap: "bg-teal-100 text-teal-700", bar: "bg-teal-500",
    },
    ai_calling: {
        label: "AI Calling", short: "Call", icon: PATHS.phone,
        badge: "border-violet-200 bg-violet-50 text-violet-800",
        chipOn: "border-violet-600 bg-violet-600 text-white", chipHover: "hover:border-violet-300 hover:bg-violet-50",
        iconWrap: "bg-violet-100 text-violet-700", bar: "bg-violet-500",
    },
};
export const CHANNEL_KEYS = Object.keys(CHANNEL_META) as ChannelKey[];

const contacted = (lead: LeadChannels | null | undefined, hide: ChannelKey[]) =>
    hide.some((ch) => (lead?.[ch]?.sent ?? 0) > 0);

const fmt = (d?: string | null) =>
    d ? new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : "No activity yet";

/* ───────────── hook ───────────── */
export function useLeadTracking(ids: string[]) {
    const [leads, setLeads] = useState<Record<string, LeadChannels | null>>({});
    const [summary, setSummary] = useState<ChannelSummary[] | null>(null);
    const [loading, setLoading] = useState(false);
    const [failed, setFailed] = useState(false);
    const [hide, setHide] = useState<ChannelKey[]>([]);
    const [tick, setTick] = useState(0);
    const summaryDone = useRef(false);
    const key = ids.join(",");

    useEffect(() => {
        const needSummary = !summaryDone.current;
        if (!ids.length && !needSummary) return;
        let dead = false;
        setLoading(true);
        setFailed(false);
        getLeadChannelStats(ids, needSummary)
            .then((r) => {
                if (dead) return;
                if (!r?.success) { setFailed(true); return; }
                setLeads((prev) => {
                    const next = { ...prev };
                    ids.forEach((id) => { next[id] = r.leads?.[id] ?? null; }); // null = looked up, never contacted
                    return next;
                });
                if (r.summary) { setSummary(r.summary); summaryDone.current = true; }
            })
            .finally(() => { if (!dead) setLoading(false); });
        return () => { dead = true; };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [key, tick]);

    const toggleHide = (ch: ChannelKey) => setHide((h) => (h.includes(ch) ? h.filter((x) => x !== ch) : [...h, ch]));

    /** hide customers already contacted on the chosen channels (unknown rows stay hidden until looked up, unless the lookup failed) */
    const filter = <T,>(items: T[], getId: (t: T) => string = (t: any) => String(t.id)) =>
        hide.length
            ? items.filter((i) => {
                  const l = leads[getId(i)];
                  if (l === undefined) return failed;
                  return !contacted(l, hide);
              })
            : items;

    /** look ids up first, then filter (for bulk-adding customers that are not on screen). Fails open. */
    const dropContacted = async <T,>(items: T[], getId: (t: T) => string = (t: any) => String(t.id)) => {
        if (!hide.length || !items.length) return items;
        const r = await getLeadChannelStats(items.map(getId), false);
        if (!r?.success) return items;
        return items.filter((i) => !contacted(r.leads?.[getId(i)], hide));
    };

    const refresh = () => { summaryDone.current = false; setTick((t) => t + 1); };

    // numbers for the chips: how many leads on the current page were already contacted per channel
    const counts = Object.fromEntries(
        CHANNEL_KEYS.map((k) => [k, ids.filter((id) => (leads[id]?.[k]?.sent ?? 0) > 0).length])
    ) as Record<ChannelKey, number>;
    const hiddenCount = hide.length ? ids.filter((id) => contacted(leads[id], hide)).length : 0;

    return { leads, summary, loading, failed, hide, toggleHide, clearHide: () => setHide([]), filter, dropContacted, refresh, counts, hiddenCount };
}
export type LeadTracking = ReturnType<typeof useLeadTracking>;

/* ───────────── per-lead badges (status pills, own row under the name) ───────────── */
export function LeadBadges({ lead, compact = false }: { lead: LeadChannels | null | undefined; compact?: boolean }) {
    if (lead === undefined) return null; // not looked up yet
    const active = CHANNEL_KEYS.filter((k) => (lead?.[k]?.sent ?? 0) > 0 || (lead?.[k]?.failed ?? 0) > 0);
    const size = compact ? "px-2 py-0.5 text-[11px] gap-1" : "px-2.5 py-1 text-xs gap-1.5";
    const ic = compact ? "h-3 w-3" : "h-3.5 w-3.5";

    if (!active.length)
        return (
            <span className="flex basis-full flex-wrap gap-1.5">
                <span className={`inline-flex items-center rounded-full border border-dashed border-emerald-300 bg-white font-semibold text-emerald-700 ${size}`}>
                    <Icon d={PATHS.check} className={ic} /> Not contacted yet
                </span>
            </span>
        );

    return (
        <span className="flex basis-full flex-wrap gap-1.5">
            {active.map((k) => {
                const s = lead![k]!;
                const onlyFailed = s.sent === 0 && s.failed > 0;
                return (
                    <span
                        key={k}
                        title={`${CHANNEL_META[k].label}: ${s.sent} sent, ${s.failed} failed. Last: ${fmt(s.lastAt)}`}
                        className={`inline-flex items-center rounded-full border font-semibold ${size} ${
                            onlyFailed ? "border-red-200 bg-red-50 text-red-700" : CHANNEL_META[k].badge
                        }`}
                    >
                        <Icon d={CHANNEL_META[k].icon} className={ic} />
                        {compact ? CHANNEL_META[k].short : CHANNEL_META[k].label}
                        <span className="rounded-full bg-white/70 px-1.5 text-[11px] font-bold leading-4">
                            {onlyFailed ? `failed ×${s.failed}` : `×${s.sent}`}
                        </span>
                    </span>
                );
            })}
        </span>
    );
}

/* ───────────── overview cards (used inside the popup and on a standalone page) ───────────── */
function OverviewCards({ lt }: { lt: LeadTracking }) {
    if (!lt.summary)
        return <p className="py-10 text-center text-sm text-slate-400">{lt.failed ? "Could not load the overview. Try Refresh." : "Loading overview…"}</p>;

    const totalSent = lt.summary.reduce((a, s) => a + s.sent, 0);
    const totalFailed = lt.summary.reduce((a, s) => a + s.failed, 0);

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">All channels, sent</p>
                    <p className="mt-0.5 text-2xl font-extrabold text-slate-900">{totalSent}</p>
                </div>
                <div className="rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                    <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">All channels, failed</p>
                    <p className={`mt-0.5 text-2xl font-extrabold ${totalFailed ? "text-red-600" : "text-slate-900"}`}>{totalFailed}</p>
                </div>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {lt.summary.map((s) => {
                    const m = CHANNEL_META[s.channel];
                    const total = s.sent + s.failed;
                    const rate = total ? Math.round((s.sent / total) * 100) : null;
                    return (
                        <div key={s.channel} className="flex flex-col rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
                            <div className="flex items-center gap-2.5">
                                <span className={`flex h-9 w-9 items-center justify-center rounded-xl ${m.iconWrap}`}>
                                    <Icon d={m.icon} className="h-5 w-5" />
                                </span>
                                <p className="text-sm font-bold text-slate-900">{m.label}</p>
                            </div>

                            <p className="mt-3 text-3xl font-extrabold leading-none text-slate-900">{s.sent}</p>
                            <p className="mt-1 text-xs font-medium text-slate-500">{s.channel === "ai_calling" ? "calls triggered" : "messages sent"}</p>

                            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                                <div className={`h-full rounded-full ${m.bar}`} style={{ width: `${rate ?? 0}%` }} />
                            </div>
                            <p className="mt-1 text-[11px] text-slate-400">{rate === null ? "No sends yet" : `${rate}% success rate`}</p>

                            <dl className="mt-3 space-y-1.5 border-t border-slate-100 pt-3 text-xs">
                                <div className="flex justify-between"><dt className="text-slate-500">Leads reached</dt><dd className="font-bold text-slate-900">{s.leadsReached}</dd></div>
                                <div className="flex justify-between"><dt className="text-slate-500">Last 7 days</dt><dd className="font-bold text-slate-900">{s.last7d}</dd></div>
                                <div className="flex justify-between"><dt className="text-slate-500">Failed</dt><dd className={`font-bold ${s.failed ? "text-red-600" : "text-slate-900"}`}>{s.failed}</dd></div>
                                <div className="flex justify-between gap-2"><dt className="text-slate-500">Last activity</dt><dd className="text-right font-semibold text-slate-700">{fmt(s.lastAt)}</dd></div>
                            </dl>
                            {s.withoutLead > 0 && (
                                <p className="mt-2 text-[11px] text-slate-400">{s.withoutLead} sends are not linked to a lead</p>
                            )}
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

/** standalone version (e.g. a dashboard page): <LeadChannelOverview lt={useLeadTracking([])} /> */
export function LeadChannelOverview({ lt }: { lt: LeadTracking }) {
    return (
        <div>
            <div className="mb-4">
                <h3 className="text-lg font-extrabold text-slate-900">Channel overview</h3>
                <p className="text-xs text-slate-500">Your outreach so far on email, WhatsApp and AI calling</p>
            </div>
            <OverviewTabs lt={lt} />
        </div>
    );
}

/* ═════════════════════════════ LOGS (server-side pagination) ═════════════════════════════ */

type LogRow = {
    id: string; customerName: string; Email: string; ContactNumber: string; CountryCode: string; contactHidden: boolean;
    Campaign: string; CustomerType: string; CustomerSubType: string; City: string; Location: string; SubLocation: string;
    channels: LeadChannels; totalSent: number; totalFailed: number; lastAt: string | null;
};
type FilterKey = "Campaign" | "CustomerType" | "CustomerSubType" | "City" | "Location" | "SubLocation";
type Sel = { id: string; name: string };
type Query = {
    page: number; limit: number; keyword: string;
    filters: Partial<Record<FilterKey, string>>;
    channels: ChannelKey[]; mode: "all" | "contacted" | "not_contacted" | "failed";
};

const EMPTY_DEP: Record<FilterKey, Sel> = {
    Campaign: { id: "", name: "" }, CustomerType: { id: "", name: "" }, CustomerSubType: { id: "", name: "" },
    City: { id: "", name: "" }, Location: { id: "", name: "" }, SubLocation: { id: "", name: "" },
};
const EMPTY_OPTS: Record<FilterKey, any[]> = { Campaign: [], CustomerType: [], CustomerSubType: [], City: [], Location: [], SubLocation: [] };
const CASCADE: Partial<Record<FilterKey, FilterKey[]>> = {
    Campaign: ["CustomerType", "CustomerSubType"],
    CustomerType: ["CustomerSubType"],
    City: ["Location", "SubLocation"],
    Location: ["SubLocation"],
};
const DEFAULT_QUERY: Query = { page: 1, limit: 25, keyword: "", filters: {}, channels: CHANNEL_KEYS, mode: "all" };

/** set while a customer-view dialog is open on top of the popup: Esc closes that first */
let closeChildDialog: (() => void) | null = null;

const copyText = async (text: string, label: string) => {
    try {
        await navigator.clipboard.writeText(text);
        toast.success(`${label} copied`);
    } catch {
        toast.error("Could not copy");
    }
};

/** number with country code, e.g. +919876543210 */
const fullNumber = (r: LogRow) => {
    const digits = String(r.ContactNumber || "").replace(/\D/g, "");
    if (!digits) return "";
    const cc = String(r.CountryCode || "91").replace(/\D/g, "");
    return `+${digits.length > 10 && digits.startsWith(cc) ? digits : cc + digits}`;
};

/** empty or placeholder values ("N/A", "NA", "-", "null"...) count as no value */
const validValue = (v?: string | null) => {
    const s = String(v ?? "").trim();
    return s && !/^(n\/?a|na|null|undefined|none|nil|-+)$/i.test(s) ? s : "";
};

const labelCls = "mb-1 block text-[11px] font-bold uppercase tracking-wide text-slate-500";
const selectCls = "h-9 rounded-lg border border-slate-300 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none focus:border-slate-500";

function CopyBtn({ text, label, disabled }: { text: string; label: string; disabled?: boolean }) {
    return (
        <button
            type="button"
            disabled={disabled}
            title={disabled ? `No ${label.toLowerCase()} available` : `Copy ${label.toLowerCase()}`}
            onClick={() => copyText(text, label)}
            className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        >
            <Icon d={PATHS.copy} className="h-3 w-3" /> {label}
        </button>
    );
}

function Pagination({ page, totalPages, total, limit, onPage }: { page: number; totalPages: number; total: number; limit: number; onPage: (p: number) => void }) {
    const from = total ? (page - 1) * limit + 1 : 0;
    const to = Math.min(total, page * limit);
    const start = Math.max(1, Math.min(page - 2, totalPages - 4));
    const pages = Array.from({ length: Math.min(5, totalPages) }, (_, i) => start + i);
    const btn = "flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-lg border px-2 text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-40";

    return (
        <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-slate-500">
                Showing <b className="text-slate-800">{from}–{to}</b> of <b className="text-slate-800">{total}</b> leads
            </p>
            <div className="flex items-center gap-1">
                <button type="button" className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`} disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
                    <Icon d={PATHS.left} className="h-3.5 w-3.5" />
                </button>
                {pages[0] > 1 && (
                    <>
                        <button type="button" className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`} onClick={() => onPage(1)}>1</button>
                        {pages[0] > 2 && <span className="px-1 text-slate-400">…</span>}
                    </>
                )}
                {pages.map((p) => (
                    <button key={p} type="button" onClick={() => onPage(p)} className={`${btn} ${p === page ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>
                        {p}
                    </button>
                ))}
                {pages[pages.length - 1] < totalPages && (
                    <>
                        {pages[pages.length - 1] < totalPages - 1 && <span className="px-1 text-slate-400">…</span>}
                        <button type="button" className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`} onClick={() => onPage(totalPages)}>{totalPages}</button>
                    </>
                )}
                <button type="button" className={`${btn} border-slate-200 bg-white text-slate-600 hover:bg-slate-50`} disabled={page >= totalPages} onClick={() => onPage(page + 1)} aria-label="Next page">
                    <Icon d={PATHS.right} className="h-3.5 w-3.5" />
                </button>
            </div>
        </div>
    );
}

function LogsPanel({ refreshKey }: { refreshKey: number }) {
    const [q, setQ] = useState<Query>(DEFAULT_QUERY);
    const [kw, setKw] = useState(""); // typed keyword, debounced into q.keyword
    const [dep, setDep] = useState<Record<FilterKey, Sel>>(EMPTY_DEP);
    const [opts, setOpts] = useState<Record<FilterKey, any[]>>(EMPTY_OPTS);
    const [rows, setRows] = useState<LogRow[]>([]);
    const [pg, setPg] = useState({ page: 1, limit: 25, total: 0, totalPages: 1 });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(false);
    const reqRef = useRef<AbortController | null>(null);
    const [viewId, setViewId] = useState<string | null>(null); // customer shown in the view dialog

    useEffect(() => {
        if (!viewId) return;
        closeChildDialog = () => setViewId(null);
        return () => { closeChildDialog = null; };
    }, [viewId]);

    // any filter change goes back to page 1; plain page change keeps it
    const patch = (p: Partial<Query>) => setQ((prev) => ({ ...prev, page: 1, ...p }));

    /* master lists: campaigns + cities load once */
    useEffect(() => {
        (async () => {
            const [campaigns, cities] = await Promise.all([getCampaign().catch(() => []), getCity().catch(() => [])]);
            setOpts((o) => ({ ...o, Campaign: Array.isArray(campaigns) ? campaigns : [], City: Array.isArray(cities) ? cities : [] }));
        })();
    }, []);

    /* keyword debounce */
    useEffect(() => {
        const t = setTimeout(() => setQ((prev) => (prev.keyword === kw.trim() ? prev : { ...prev, page: 1, keyword: kw.trim() })), 400);
        return () => clearTimeout(t);
    }, [kw]);

    /* fetch (server-side pagination), latest request wins */
    useEffect(() => {
        reqRef.current?.abort();
        const ctrl = new AbortController();
        reqRef.current = ctrl;
        setLoading(true);
        setError(false);
        getChannelLogs(q, ctrl.signal).then((r) => {
            if (r?.aborted) return;
            if (!r?.success) { setError(true); setLoading(false); return; }
            setRows(r.data || []);
            setPg(r.pagination);
            setLoading(false);
        });
        return () => ctrl.abort();
    }, [JSON.stringify(q), refreshKey]); // eslint-disable-line react-hooks/exhaustive-deps

    /* cascading master filters (same chain as the customer page) */
    const pick = async (key: FilterKey, obj: any) => {
        const clear = CASCADE[key] ?? [];
        const next = { ...dep, [key]: { id: obj._id, name: obj.Name } };
        clear.forEach((k) => { next[k] = { id: "", name: "" }; });
        setDep(next);
        setOpts((o) => { const n = { ...o }; clear.forEach((k) => { n[k] = []; }); return n; });
        patch({ filters: { ...q.filters, [key]: obj.Name, ...Object.fromEntries(clear.map((k) => [k, ""])) } });

        try {
            if (key === "Campaign") {
                const res = await getTypesByCampaign(obj._id);
                setOpts((o) => ({ ...o, CustomerType: res || [] }));
            } else if (key === "CustomerType") {
                const res = await getSubtypeByCampaignAndType(dep.Campaign.id, obj._id);
                setOpts((o) => ({ ...o, CustomerSubType: res || [] }));
            } else if (key === "City") {
                const res = await getLocationByCity(obj._id);
                setOpts((o) => ({ ...o, Location: res || [] }));
            } else if (key === "Location") {
                const res = await getsubLocationByCityLoc(dep.City.id, obj._id);
                setOpts((o) => ({ ...o, SubLocation: res || [] }));
            }
        } catch {
            /* dependent list stays empty */
        }
    };

    const clearAll = () => {
        setDep(EMPTY_DEP);
        setOpts((o) => ({ ...EMPTY_OPTS, Campaign: o.Campaign, City: o.City }));
        setKw("");
        setQ({ ...DEFAULT_QUERY, limit: q.limit });
    };

    const toggleChannel = (k: ChannelKey) => {
        if (q.channels.includes(k) && q.channels.length === 1) return; // keep at least one channel selected
        patch({ channels: q.channels.includes(k) ? q.channels.filter((x) => x !== k) : [...q.channels, k] });
    };

    const activeFilters = Object.values(q.filters).filter(Boolean).length + (q.keyword ? 1 : 0) + (q.mode !== "all" ? 1 : 0);

    const sel = (key: FilterKey, label: string, valueBy: "id" | "name", searchable = false) => (
        <ObjectSelect
            options={opts[key]}
            label={label}
            value={dep[key][valueBy]}
            getLabel={(item: any) => item?.Name || ""}
            getId={(item: any) => item?._id || ""}
            onChange={(id: string) => {
                const obj = opts[key].find((i: any) => i._id === id);
                if (obj) pick(key, obj);
            }}
            {...(searchable ? { isSearchable: true } : {})}
        />
    );

    const allChannels = q.channels.length === CHANNEL_KEYS.length;
    const chLabel = q.channels.map((k) => CHANNEL_META[k].label).join(", ");
    const summaryText =
        q.mode === "all"
            ? "Pick Contacted, Not contacted or Failed to filter by the channels below."
            : q.mode === "failed"
            ? allChannels ? "Leads with at least one failed send on any channel." : `Leads with at least one failed send on: ${chLabel}.`
            : q.mode === "not_contacted"
            ? allChannels ? "Leads never contacted on any channel." : `Leads not contacted on: ${chLabel}.`
            : allChannels ? "Leads contacted on at least one channel." : `Leads contacted on at least one of: ${chLabel}.`;

    return (
        <div className="space-y-4">
            {/* filters */}
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                <div className="grid grid-cols-3 gap-4 max-md:grid-cols-1 max-lg:grid-cols-2">
                    {sel("Campaign", "Campaign", "id")}
                    {sel("CustomerType", "Customer Type", "name")}
                    {sel("CustomerSubType", "Customer Subtype", "name")}
                    {sel("City", "City", "id")}
                    {sel("Location", "Location", "id", true)}
                    {sel("SubLocation", "Sub Location", "id", true)}
                </div>

                <div className="flex flex-wrap items-end gap-3 border-t border-slate-100 pt-4">
                    <div className="min-w-[220px] flex-1">
                        <label className={labelCls}>Search</label>
                        <div className="relative">
                            <Icon d={PATHS.search} className="pointer-events-none absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                value={kw}
                                onChange={(e) => setKw(e.target.value)}
                                placeholder="Name, email or number"
                                className="h-9 w-full rounded-lg border border-slate-300 bg-white pl-8 pr-3 text-sm outline-none focus:border-slate-500"
                            />
                        </div>
                    </div>

                    <div>
                        <label className={labelCls}>Status</label>
                        <div className="inline-flex overflow-hidden rounded-lg border border-slate-300">
                            {([["all", "All leads"], ["contacted", "Contacted"], ["not_contacted", "Not contacted"], ["failed", "Failed"]] as const).map(([m, text]) => (
                                <button
                                    key={m}
                                    type="button"
                                    onClick={() => patch({ mode: m })}
                                    className={`h-9 cursor-pointer px-3 text-xs font-semibold transition ${q.mode === m ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}
                                >
                                    {text}
                                </button>
                            ))}
                        </div>
                    </div>

                    <div>
                        <label className={labelCls}>Per page</label>
                        <select className={selectCls} value={q.limit} onChange={(e) => patch({ limit: Number(e.target.value) })}>
                            {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
                        </select>
                    </div>

                    <button
                        type="button"
                        onClick={clearAll}
                        disabled={!activeFilters}
                        className="h-9 cursor-pointer rounded-lg border border-slate-300 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                        Clear all
                    </button>
                </div>

                <div className={q.mode === "all" ? "opacity-50" : ""}>
                    <label className={labelCls}>Channels</label>
                    <div role="group" aria-label="Channel filter" className="flex flex-wrap gap-2">
                        {CHANNEL_KEYS.map((k) => {
                            const on = q.channels.includes(k);
                            const m = CHANNEL_META[k];
                            return (
                                <button
                                    key={k}
                                    type="button"
                                    aria-pressed={on}
                                    disabled={q.mode === "all"}
                                    onClick={() => toggleChannel(k)}
                                    className={`inline-flex h-9 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-xs font-semibold transition disabled:cursor-not-allowed ${on ? m.chipOn : `border-slate-300 bg-white text-slate-700 ${m.chipHover}`}`}
                                >
                                    <Icon d={on ? PATHS.check : m.icon} className="h-3.5 w-3.5" />
                                    {m.label}
                                </button>
                            );
                        })}
                    </div>
                    <p className="mt-2 text-xs text-slate-500">{summaryText}</p>
                </div>
            </div>

            {/* table */}
            <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                <div className={`overflow-x-auto transition-opacity ${loading ? "opacity-60" : ""}`}>
                    <table className="w-full min-w-[980px] text-left text-sm">
                        <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wide text-slate-500">
                            <tr>
                                <th className="px-4 py-3">Lead</th>
                                <th className="px-4 py-3">Contact</th>
                                <th className="px-4 py-3">Location</th>
                                <th className="px-4 py-3">Channel activity</th>
                                <th className="px-4 py-3 text-right">Sent</th>
                                <th className="px-4 py-3">Last sent</th>
                                <th className="px-4 py-3">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                            {error && (
                                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-red-600">Could not load logs. Try Refresh.</td></tr>
                            )}
                            {!error && !loading && rows.length === 0 && (
                                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">No leads match these filters.</td></tr>
                            )}
                            {!error && loading && rows.length === 0 && (
                                <tr><td colSpan={7} className="px-4 py-12 text-center text-sm text-slate-400">Loading…</td></tr>
                            )}
                            {!error && rows.map((r) => {
                                const number = fullNumber(r);
                                return (
                                    <tr key={r.id} className="align-top hover:bg-slate-50/60">
                                        <td className="px-4 py-3">
                                            <p className="font-semibold text-slate-900">{r.customerName || "—"}</p>
                                            <p className="mt-0.5 text-[11px] text-slate-500">
                                                {[r.Campaign, r.CustomerType, r.CustomerSubType].filter(Boolean).join(" › ") || "—"}
                                            </p>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-slate-700">
                                            <p className="break-all">{validValue(r.Email) || <span className="text-slate-400">No email</span>}</p>
                                            <p className="mt-0.5 font-medium">{r.contactHidden ? <span className="text-slate-400">Hidden</span> : r.ContactNumber || <span className="text-slate-400">No number</span>}</p>
                                        </td>
                                        <td className="px-4 py-3 text-xs text-slate-600">
                                            {[r.City, r.Location, r.SubLocation].filter(Boolean).join(", ") || "—"}
                                        </td>
                                        <td className="px-4 py-3">
                                            <div className="flex"><LeadBadges lead={r.channels} compact /></div>
                                        </td>
                                        <td className="px-4 py-3 text-right">
                                            <p className="font-bold text-slate-900">{r.totalSent}</p>
                                            {r.totalFailed > 0 && <p className="text-[11px] font-semibold text-red-600">{r.totalFailed} failed</p>}
                                        </td>
                                        <td className="whitespace-nowrap px-4 py-3 text-xs text-slate-600">{fmt(r.lastAt)}</td>
                                        <td className="px-4 py-3">
                                            <div className="flex flex-wrap gap-1.5">
                                                <button
                                                    type="button"
                                                    title="View customer"
                                                    onClick={() => setViewId(r.id)}
                                                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1 text-[11px] font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                                                >
                                                    <Icon d={PATHS.eye} className="h-3 w-3" /> View
                                                </button>
                                                <CopyBtn text={validValue(r.Email)} label="Email" disabled={!validValue(r.Email)} />
                                                <CopyBtn text={number} label="Number" disabled={!number || r.contactHidden} />
                                            </div>
                                        </td>
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </div>
                <div className="border-t border-slate-100 px-4 py-3">
                    <Pagination page={pg.page} totalPages={pg.totalPages} total={pg.total} limit={pg.limit} onPage={(p) => setQ((prev) => ({ ...prev, page: p }))} />
                </div>
            </div>

            <CustomerViewDialog
                isOpen={!!viewId}
                customerId={viewId}
                onClose={() => setViewId(null)}
            />
        </div>
    );
}

/* ───────────── Overview + Lead logs tabs (shared by the popup and the standalone page) ───────────── */
function OverviewTabs({ lt }: { lt: LeadTracking }) {
    const [tab, setTab] = useState<"overview" | "logs">("overview");
    const [logsSeen, setLogsSeen] = useState(false); // mount logs on first visit, keep filters afterwards
    const [logsTick, setLogsTick] = useState(0);

    const go = (t: "overview" | "logs") => { setTab(t); if (t === "logs") setLogsSeen(true); };
    const refresh = () => { lt.refresh(); setLogsTick((n) => n + 1); };

    const tabCls = (t: string) =>
        `cursor-pointer border-b-2 px-4 py-2.5 text-sm font-semibold transition ${tab === t ? "border-slate-900 text-slate-900" : "border-transparent text-slate-500 hover:text-slate-800"}`;

    return (
        <div>
            <div className="mb-4 flex items-center justify-between border-b border-slate-200">
                <div role="tablist" className="flex gap-1">
                    <button role="tab" aria-selected={tab === "overview"} type="button" className={tabCls("overview")} onClick={() => go("overview")}>Overview</button>
                    <button role="tab" aria-selected={tab === "logs"} type="button" className={tabCls("logs")} onClick={() => go("logs")}>Lead logs</button>
                </div>
                <button type="button" onClick={refresh} className="mb-1 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                    <Icon d={PATHS.refresh} className={`h-3.5 w-3.5 ${lt.loading ? "animate-spin" : ""}`} /> Refresh
                </button>
            </div>

            <div className={tab === "overview" ? "" : "hidden"}>
                <OverviewCards lt={lt} />
            </div>
            {(logsSeen || tab === "logs") && (
                <div className={tab === "logs" ? "" : "hidden"}>
                    <LogsPanel refreshKey={logsTick} />
                </div>
            )}
        </div>
    );
}

/* ───────────── popup ───────────── */
function OverviewModal({ lt, onClose }: { lt: LeadTracking; onClose: () => void }) {
    useEffect(() => {
        // capture phase on window: runs before parent dialogs (e.g. the campaign dialog) see the key,
        // so Esc closes only the top-most layer (view dialog first, then this popup)
        const esc = (e: KeyboardEvent) => {
            if (e.key !== "Escape") return;
            e.stopPropagation();
            if (closeChildDialog) closeChildDialog();
            else onClose();
        };
        window.addEventListener("keydown", esc, true);
        return () => window.removeEventListener("keydown", esc, true);
    }, [onClose]);

    return createPortal(
        <div className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-900/60 p-3 backdrop-blur-sm" onMouseDown={onClose}>
            <div
                role="dialog"
                aria-label="Channel overview"
                onMouseDown={(e) => e.stopPropagation()}
                className="flex h-[92vh] w-full max-w-7xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-center justify-between border-b border-slate-100 px-6 py-4">
                    <div>
                        <h3 className="text-lg font-extrabold text-slate-900">Channel overview</h3>
                        <p className="text-xs text-slate-500">Your outreach so far on email, WhatsApp and AI calling</p>
                    </div>
                    <button type="button" aria-label="Close" onClick={onClose} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 hover:text-slate-900">
                        <Icon d={PATHS.close} />
                    </button>
                </div>
                <div className="flex-1 overflow-y-auto bg-slate-50/60 p-6">
                    <OverviewTabs lt={lt} />
                </div>
            </div>
        </div>,
        document.body
    );
}

/* ───────────── the filter bar ───────────── */
export function LeadTrackingBar({ lt, compact = false }: { lt: LeadTracking; compact?: boolean }) {
    const [open, setOpen] = useState(false);

    return (
        <div className={`rounded-xl border border-slate-200 bg-white shadow-sm ${compact ? "p-2.5" : "p-4"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0">
                    <p className={`font-bold text-slate-900 ${compact ? "text-xs" : "text-sm"}`}>Outreach history</p>
                    {!compact && <p className="text-xs text-slate-500">Hide leads you already contacted on a channel</p>}
                </div>
                <button
                    type="button"
                    onClick={() => setOpen(true)}
                    className={`inline-flex cursor-pointer items-center gap-2 rounded-lg border border-slate-300 bg-white font-semibold text-slate-700 transition hover:border-slate-400 hover:bg-slate-50 ${
                        compact ? "px-2.5 py-1.5 text-xs" : "px-3.5 py-2 text-[13px]"
                    }`}
                >
                    <Icon d={PATHS.chart} className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
                    Channel overview
                </button>
            </div>

            <div role="group" aria-label="Hide leads already contacted on" className={`flex flex-wrap gap-2 ${compact ? "mt-2" : "mt-3"}`}>
                {CHANNEL_KEYS.map((k) => {
                    const on = lt.hide.includes(k);
                    const m = CHANNEL_META[k];
                    const n = lt.counts[k];
                    return (
                        <button
                            key={k}
                            type="button"
                            aria-pressed={on}
                            title={on ? `Showing leads not yet contacted on ${m.label}` : `Hide leads already contacted on ${m.label}`}
                            onClick={() => lt.toggleHide(k)}
                            className={`inline-flex cursor-pointer items-center rounded-full border font-semibold transition ${
                                compact ? "h-8 gap-1.5 px-3 text-xs" : "h-10 gap-2 px-4 text-sm"
                            } ${on ? m.chipOn : `border-slate-300 bg-white text-slate-700 ${m.chipHover}`}`}
                        >
                            <Icon d={on ? PATHS.check : m.icon} className={compact ? "h-3.5 w-3.5" : "h-4 w-4"} />
                            {compact ? m.short : m.label}
                            {n > 0 && (
                                <span className={`rounded-full px-1.5 text-[11px] font-bold leading-5 ${on ? "bg-white/25 text-white" : "bg-slate-100 text-slate-600"}`}>
                                    {n}
                                </span>
                            )}
                        </button>
                    );
                })}
            </div>

            {lt.hide.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span>
                        {lt.loading
                            ? "Checking history…"
                            : lt.failed
                            ? "Could not check history, showing everyone."
                            : `${lt.hiddenCount} lead${lt.hiddenCount === 1 ? "" : "s"} on this page hidden`}
                    </span>
                    <button type="button" onClick={lt.clearHide} className="cursor-pointer font-semibold text-slate-700 hover:underline">
                        Clear filters
                    </button>
                </div>
            )}

            {open && <OverviewModal lt={lt} onClose={() => setOpen(false)} />}
        </div>
    );
}