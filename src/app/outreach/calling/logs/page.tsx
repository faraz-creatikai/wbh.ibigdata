"use client"

import React, { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import {
    Search, History, PhoneOutgoing, PhoneMissed, Clock, CheckCircle2, AlertCircle, Loader2, RefreshCcw,
    FileText, X, Phone, Settings2, IndianRupee, Copy, User, Layers, PhoneForwarded, Timer,
    ChevronLeft, ChevronRight, ArrowUpDown, BarChart3, Coins, Sun, Activity, Info, AlertTriangle, PhoneCall,
} from "lucide-react"

import { getOutreachCallReport, getOutreachCallById, getOutreachAgents } from "@/store/outreachcalling/outreachcalling"
import {
    OutreachCallReportResponse, OutreachCallStatus, OutreachCostByTool, OutreachReportCall,
    OutreachReportCount, OutreachReportDay, OutreachReportHour, OutreachVoiceAgent, getEndKind,
} from "@/store/outreachcalling/outreachcalling.interface"
import DateRangeDropdown from "@/app/component/datafields/DateRangeDropdown"

// ---------------------------------------------------------------------------
// CONFIG
// ---------------------------------------------------------------------------
const STATUS_TABS: { id: "ALL" | OutreachCallStatus; label: string }[] = [
    { id: "ALL", label: "All Calls" },
    { id: "COMPLETED", label: "Completed" },
    { id: "IN_PROGRESS", label: "In Progress" },
    { id: "QUEUED", label: "Queued" },
    { id: "FAILED", label: "Failed" },
    { id: "NO_ANSWER", label: "No Answer" },
]

const PRESETS = [
    { id: "today", label: "Today", days: 1 },
    { id: "7d", label: "Last 7 days", days: 7 },
    { id: "30d", label: "Last 30 days", days: 30 },
    { id: "90d", label: "Last 90 days", days: 90 },
] as const

const PAGE_SIZE_OPTIONS = [10, 20, 50, 100]

// Where every rupee goes. Colors are used by the stacked cost chart and the legend.
const TOOLS: { key: keyof OutreachCostByTool; label: string; color: string }[] = [
    { key: "llm", label: "AI model (LLM)", color: "#6366f1" },
    { key: "tts", label: "Voice (TTS)", color: "#10b981" },
    { key: "stt", label: "Speech-to-text (STT)", color: "#f59e0b" },
    { key: "telephony", label: "Telephony (Plivo)", color: "#0ea5e9" },
    { key: "other", label: "Older calls (not itemised)", color: "#9ca3af" },
]

type ChartMetric = "calls" | "talk" | "cost"
const CHART_METRICS: { id: ChartMetric; label: string }[] = [
    { id: "calls", label: "Calls" },
    { id: "talk", label: "Talk min" },
    { id: "cost", label: "Cost" },
]

const END_LABELS: Record<string, string> = {
    caller_hung_up: "Caller hung up",
    ended_by_agent: "Ended by agent",
    transferred: "Transferred",
    auto_cut: "Auto-cut (time limit)",
    voicemail: "Voicemail / machine",
    other: "Other",
}

// ---------------------------------------------------------------------------
// HELPERS
// ---------------------------------------------------------------------------
const IST_OFFSET_MS = 330 * 60 * 1000
// Today (or N days away) as a YYYY-MM-DD India date
const istDate = (offsetDays = 0) =>
    new Date(Date.now() + IST_OFFSET_MS + offsetDays * 86400000).toISOString().slice(0, 10)

const fmtNum = (n?: number | null) => (n ?? 0).toLocaleString("en-IN")
const fmtInr = (n?: number | null) => {
    const v = Number(n || 0)
    return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: v < 10 ? 3 : 2 })}`
}
const formatTalkTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0s"
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
}
const fmtDay = (ymd: string) =>
    new Date(`${ymd}T00:00:00Z`).toLocaleDateString("en-IN", { day: "numeric", month: "short", timeZone: "UTC" })
const prettify = (s?: string | null) =>
    (END_LABELS[s || ""] || (s || "").replace(/_/g, " ").toLowerCase().replace(/^./, (c) => c.toUpperCase()))

// Cost of one call split per tool (older calls have no split: everything is "not itemised")
const callTools = (c: OutreachReportCall): OutreachCostByTool => {
    const b = c.costBreakdown || null
    const llm = Number(b?.llm) || 0, tts = Number(b?.tts) || 0, stt = Number(b?.stt) || 0
    const telephony = Number(c.telephonyCostInr) || 0
    const total = Number(c.estimatedCostInr) || 0
    return { llm, tts, stt, telephony, other: Math.max(0, total - (llm + tts + stt + telephony)) }
}

// ---------------------------------------------------------------------------
// SMALL BUILDING BLOCKS
// ---------------------------------------------------------------------------
const TONES = {
    primary: "bg-[var(--color-primary-lighter)] text-[var(--color-primary)]",
    green: "bg-emerald-50 text-emerald-600",
    red: "bg-red-50 text-red-600",
    purple: "bg-purple-50 text-purple-600",
    amber: "bg-amber-50 text-amber-600",
    blue: "bg-blue-50 text-blue-600",
} as const

const Card = ({ title, icon: Icon, right, children, className = "" }: {
    title: string; icon?: React.ElementType; right?: React.ReactNode; children: React.ReactNode; className?: string
}) => (
    <div className={`min-w-0 rounded-xl border border-slate-200 bg-white p-4 ${className}`}>
        <div className="mb-3 flex items-center justify-between gap-3">
            <h4 className="flex items-center gap-1.5 text-xs font-bold text-slate-500">
                {Icon && <Icon size={14} />} {title}
            </h4>
            {right}
        </div>
        {children}
    </div>
)

const Kpi = ({ label, value, sub, icon: Icon, tone = "primary" }: {
    label: string; value: React.ReactNode; sub?: React.ReactNode; icon: React.ElementType; tone?: keyof typeof TONES
}) => (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 sm:px-4">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${TONES[tone]}`}><Icon size={18} /></span>
        <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-0.5 truncate text-xl font-extrabold leading-tight text-slate-900">{value}</p>
            {sub && <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">{sub}</p>}
        </div>
    </div>
)

const BarList = ({ items, empty, showCost = false }: { items: OutreachReportCount[]; empty: string; showCost?: boolean }) => {
    if (!items.length) return <p className="text-sm text-slate-500">{empty}</p>
    const total = items.reduce((s, i) => s + i.count, 0) || 1
    const max = Math.max(1, ...items.map((i) => i.count))
    return (
        <ul className="space-y-2.5">
            {items.map((i) => (
                <li key={i.name}>
                    <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                        <span className="truncate font-medium text-slate-700" title={i.name}>{prettify(i.name)}</span>
                        <span className="shrink-0 font-bold text-slate-800">
                            {fmtNum(i.count)} <span className="font-medium text-slate-400">({Math.round((i.count / total) * 100)}%)</span>
                            {showCost && <span className="ml-1.5 font-medium text-slate-500">{fmtInr(i.cost)}</span>}
                        </span>
                    </div>
                    <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                        <div className="h-full rounded-full bg-[var(--color-primary)]" style={{ width: `${(i.count / max) * 100}%` }} />
                    </div>
                </li>
            ))}
        </ul>
    )
}

// ---------------------------------------------------------------------------
// CHARTS
// ---------------------------------------------------------------------------
const DailyChart = ({ days, metric }: { days: OutreachReportDay[]; metric: ChartMetric }) => {
    const [hover, setHover] = useState<number | null>(null)
    const valueOf = (d: OutreachReportDay) => (metric === "calls" ? d.calls : metric === "talk" ? d.talkSeconds / 60 : d.cost)
    const max = Math.max(0.0001, ...days.map(valueOf))
    const h = hover !== null ? days[hover] : null

    return (
        <div>
            <p className="h-5 truncate text-xs font-medium text-slate-500">
                {h ? (
                    <>
                        <span className="font-bold text-slate-800">{fmtDay(h.date)}</span>{" · "}
                        {metric === "calls" && <>{fmtNum(h.answered)} answered, {fmtNum(h.notAnswered)} not answered</>}
                        {metric === "talk" && <>{(h.talkSeconds / 60).toFixed(1)} talk minutes</>}
                        {metric === "cost" && <>{fmtInr(h.cost)}</>}
                    </>
                ) : "Tap or hover a bar for details"}
            </p>

            <div className="mt-1 flex h-44 items-end gap-[2px]" onMouseLeave={() => setHover(null)}>
                {days.map((d, i) => (
                    <div
                        key={d.date}
                        className={`flex h-full min-w-[3px] flex-1 cursor-pointer flex-col justify-end rounded-sm ${hover === i ? "bg-slate-100" : ""}`}
                        onMouseEnter={() => setHover(i)}
                        onClick={() => setHover(i)}
                    >
                        {metric === "calls" ? (
                            <>
                                <div className="rounded-t-sm bg-slate-300" style={{ height: `${(d.notAnswered / max) * 100}%`, minHeight: d.notAnswered > 0 ? 2 : 0 }} />
                                <div className="bg-[var(--color-primary)]" style={{ height: `${(d.answered / max) * 100}%`, minHeight: d.answered > 0 ? 2 : 0 }} />
                            </>
                        ) : metric === "cost" ? (
                            // stacked: one slice per tool
                            [...TOOLS].reverse().map((t) => (
                                <div key={t.key} style={{ height: `${(d.byTool[t.key] / max) * 100}%`, background: t.color, minHeight: d.byTool[t.key] > 0 ? 1 : 0 }} />
                            ))
                        ) : (
                            <div className="rounded-t-sm bg-[var(--color-primary)]" style={{ height: `${(valueOf(d) / max) * 100}%`, minHeight: valueOf(d) > 0 ? 2 : 0 }} />
                        )}
                    </div>
                ))}
            </div>

            <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400">
                <span>{days.length ? fmtDay(days[0].date) : ""}</span>
                <span>{days.length > 2 ? fmtDay(days[Math.floor(days.length / 2)].date) : ""}</span>
                <span>{days.length ? fmtDay(days[days.length - 1].date) : ""}</span>
            </div>

            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] font-medium text-slate-500">
                {metric === "calls" && (
                    <>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-[var(--color-primary)]" /> Answered</span>
                        <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm bg-slate-300" /> Not answered</span>
                    </>
                )}
                {metric === "cost" && TOOLS.map((t) => (
                    <span key={t.key} className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: t.color }} /> {t.label}</span>
                ))}
            </div>
        </div>
    )
}

const HourlyChart = ({ hours }: { hours: OutreachReportHour[] }) => {
    const [hover, setHover] = useState<number | null>(null)
    const h = hover !== null ? hours[hover] : null
    return (
        <div>
            <p className="h-5 truncate text-xs font-medium text-slate-500">
                {h ? (
                    <><span className="font-bold text-slate-800">{h.label}</span>{" · "}{h.pickupRate}% answered ({fmtNum(h.answered)} of {fmtNum(h.attempts)} calls)</>
                ) : "Answered rate by hour of day (IST)"}
            </p>
            <div className="mt-1 flex h-32 items-end gap-[3px]" onMouseLeave={() => setHover(null)}>
                {hours.map((x, i) => (
                    <div key={x.hour} className="flex h-full flex-1 cursor-pointer flex-col justify-end" onMouseEnter={() => setHover(i)} onClick={() => setHover(i)}>
                        <div
                            className={`rounded-t-sm ${x.attempts === 0 ? "bg-slate-200" : "bg-[var(--color-primary)]"} ${hover === i ? "opacity-100" : "opacity-80"}`}
                            style={{ height: `${x.attempts === 0 ? 2 : Math.max(x.pickupRate, 2)}%` }}
                        />
                    </div>
                ))}
            </div>
            <div className="mt-1.5 flex justify-between text-[10px] font-medium text-slate-400">
                {[0, 6, 12, 18, 23].map((hr) => <span key={hr}>{String(hr).padStart(2, "0")}:00</span>)}
            </div>
        </div>
    )
}

// Where the money goes: total per tool + share
const CostByTool = ({ byTool, total, telephonyTracked }: { byTool: OutreachCostByTool; total: number; telephonyTracked: boolean }) => {
    const sum = total || TOOLS.reduce((s, t) => s + byTool[t.key], 0) || 1
    return (
        <div>
            <ul className="space-y-3">
                {TOOLS.filter((t) => t.key !== "other" || byTool.other > 0).map((t) => (
                    <li key={t.key}>
                        <div className="mb-1 flex items-baseline justify-between gap-3 text-xs">
                            <span className="flex items-center gap-1.5 font-medium text-slate-700">
                                <span className="h-2.5 w-2.5 rounded-sm" style={{ background: t.color }} /> {t.label}
                            </span>
                            <span className="shrink-0 font-bold text-slate-800">
                                {fmtInr(byTool[t.key])} <span className="font-medium text-slate-400">({Math.round((byTool[t.key] / sum) * 100)}%)</span>
                            </span>
                        </div>
                        <div className="h-1.5 overflow-hidden rounded-full bg-slate-100">
                            <div className="h-full rounded-full" style={{ width: `${(byTool[t.key] / sum) * 100}%`, background: t.color }} />
                        </div>
                    </li>
                ))}
            </ul>
            <div className="mt-3 flex items-center justify-between border-t border-slate-100 pt-3 text-sm">
                <span className="font-semibold text-slate-600">Total</span>
                <span className="font-extrabold text-slate-900">{fmtInr(total)}</span>
            </div>
            {!telephonyTracked && (
                <p className="mt-2 text-[11px] leading-relaxed text-slate-400">Telephony (Plivo) cost has not been recorded for any call in this range yet.</p>
            )}
            {byTool.other > 0 && (
                <p className="mt-1 text-[11px] leading-relaxed text-slate-400">"Older calls" were saved before the per-tool split existed, so their cost can't be itemised.</p>
            )}
        </div>
    )
}

// ---------------------------------------------------------------------------
// PAGE
// ---------------------------------------------------------------------------
export default function OutreachCallLogsPage() {
    // data
    const [report, setReport] = useState<OutreachCallReportResponse | null>(null)
    const [agents, setAgents] = useState<OutreachVoiceAgent[]>([])
    const [isFetching, setIsFetching] = useState(true)
    const [loadError, setLoadError] = useState(false)
    const [refreshTick, setRefreshTick] = useState(0)
    const reqIdRef = useRef(0) // ignores slow responses that arrive after a newer request
    const tableTopRef = useRef<HTMLDivElement>(null)

    // filters
    const [preset, setPreset] = useState<string>("30d")
    const [startDate, setStartDate] = useState(istDate(-29))
    const [endDate, setEndDate] = useState(istDate(0))
    const [statusFilter, setStatusFilter] = useState<"ALL" | OutreachCallStatus>("ALL")
    const [agentFilter, setAgentFilter] = useState("ALL")
    const [modeFilter, setModeFilter] = useState("ALL")
    const [searchInput, setSearchInput] = useState("")
    const [search, setSearch] = useState("")
    const [sortOrder, setSortOrder] = useState<"asc" | "desc">("desc")
    const [page, setPage] = useState(1)
    const [limit, setLimit] = useState(20)
    const [chartMetric, setChartMetric] = useState<ChartMetric>("calls")

    // details dialog
    const [selectedCall, setSelectedCall] = useState<OutreachReportCall | null>(null)
    const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null)

    const rangeInvalid = !startDate || !endDate || startDate > endDate

    // agents (for the filter) load once
    useEffect(() => {
        getOutreachAgents().then((res) => { if (res.success && res.data) setAgents(res.data) })
    }, [])

    // search is sent to the server 400 ms after the user stops typing
    useEffect(() => {
        const t = setTimeout(() => { setSearch(searchInput.trim()); setPage(1) }, 400)
        return () => clearTimeout(t)
    }, [searchInput])

    // load the report whenever a filter, the page or the refresh button changes
    useEffect(() => {
        if (rangeInvalid) return
        const id = ++reqIdRef.current
        setIsFetching(true)
        setLoadError(false)
        ;(async () => {
            const res = await getOutreachCallReport({
                page, limit, startDate, endDate, sortOrder,
                ...(statusFilter !== "ALL" && { status: statusFilter }),
                ...(agentFilter !== "ALL" && { agentId: agentFilter }),
                ...(modeFilter !== "ALL" && { mode: modeFilter }),
                ...(search && { search }),
            })
            if (id !== reqIdRef.current) return // a newer request is already running
            if (res?.success) setReport(res)
            else { setLoadError(true); toast.error(res?.message || "Failed to load outreach call logs") }
            setIsFetching(false)
        })()
    }, [page, limit, startDate, endDate, statusFilter, agentFilter, modeFilter, search, sortOrder, refreshTick, rangeInvalid])

    // ---- handlers ----
    const handlePreset = (id: string, days: number) => {
        setPreset(id)
        setStartDate(istDate(-(days - 1)))
        setEndDate(istDate(0))
        setPage(1)
    }
    const goToPage = (p: number) => { setPage(p); tableTopRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }) }
    const refresh = () => setRefreshTick((t) => t + 1)
    const changeFilter = <T,>(set: (v: T) => void) => (v: T) => { set(v); setPage(1) }
    const toggleSort = () => { setSortOrder((s) => (s === "desc" ? "asc" : "desc")); setPage(1) }

    const handleOpenDetails = async (call: OutreachReportCall) => {
        setSelectedCall(call) // open at once with the row data, then load the full transcript
        setLoadingDetailId(call.id)
        const res = await getOutreachCallById(call.id)
        setLoadingDetailId(null)
        if (res.success && res.data) setSelectedCall({ ...call, ...(res.data as any) })
    }

    const handleCopyTranscript = (call: OutreachReportCall) => {
        const turns = Array.isArray(call.transcript) ? call.transcript : []
        if (!turns.length) return toast.error("No transcript available to copy")
        const formatted = turns.map((t) => `${t.role === "assistant" ? "AI Agent" : "Recipient"}: ${t.text}`).join("\n")
        navigator.clipboard.writeText(formatted).then(() => toast.success("Transcript copied to clipboard")).catch(() => toast.error("Failed to copy transcript"))
    }

    // ---- derived ----
    const summary = report?.summary
    const pagination = report?.pagination
    const calls = report?.calls ?? []
    const total = pagination?.total ?? 0
    const totalPages = pagination?.totalPages ?? 1
    const fromRow = total ? (page - 1) * limit + 1 : 0
    const toRow = (page - 1) * limit + calls.length

    const pageNumbers = useMemo(() => {
        const first = Math.max(1, Math.min(page - 2, totalPages - 4))
        const last = Math.min(totalPages, first + 4)
        return Array.from({ length: last - first + 1 }, (_, i) => first + i)
    }, [page, totalPages])

    const bestHour = useMemo(() => {
        const ok = (report?.hourly ?? []).filter((h) => h.attempts >= 3)
        return ok.length ? ok.reduce((b, h) => (h.pickupRate > b.pickupRate ? h : b), ok[0]) : null
    }, [report])

    const showSkeleton = !report && isFetching
    const dim = isFetching && !!report

    const EndBadge = ({ notes }: { notes?: string | null }) => {
        const kind = getEndKind(notes)
        if (kind === "transferred")
            return <span className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200"><PhoneForwarded className="h-2.5 w-2.5" /> Transferred</span>
        if (kind === "cut")
            return <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200"><Timer className="h-2.5 w-2.5" /> Auto-cut</span>
        return null
    }

    const getStatusBadge = (status: OutreachCallStatus) => {
        switch (status) {
            case "COMPLETED":
                return <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200"><CheckCircle2 className="h-3 w-3" />Completed</span>
            case "IN_PROGRESS":
                return <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)] ring-1 ring-[var(--color-primary-light)]"><span className="h-1.5 w-1.5 animate-ping rounded-full bg-[var(--color-primary)]" />In Progress</span>
            case "QUEUED":
                return <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200"><Clock className="h-3 w-3" />Queued</span>
            case "NO_ANSWER":
                return <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200"><PhoneMissed className="h-3 w-3" />No Answer</span>
            default:
                return <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600 ring-1 ring-red-200"><AlertCircle className="h-3 w-3" />Failed</span>
        }
    }

    const selectCls = "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"

    return (
        <div className="min-h-screen w-full overflow-hidden rounded-2xl bg-white text-slate-900">
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

            {/* ================= HEADER ================= */}
            <div className="w-full border-b border-slate-200 bg-white px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                            <img src="/taskbot.png" alt="Outreach Call Logs" className="h-full w-full object-contain" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-xl font-semibold tracking-tight text-slate-900">Outreach Call Logs</h1>
                                <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">{fmtNum(total)} Sessions</span>
                            </div>
                            <p className="mt-0.5 text-sm text-slate-500">Audit AI voice calls, talk durations, transcripts and what each call cost</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        <button type="button" disabled={isFetching || rangeInvalid} onClick={refresh}
                            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50">
                            <RefreshCcw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} /> Refresh
                        </button>
                        <Link href="/outreach/calling/agents" className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]">
                            <Settings2 className="h-4 w-4" /> Agents
                        </Link>
                        <Link href="/outreach/calling" className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-[var(--color-primary-dark)]">
                            <Phone className="h-4 w-4" /> Open Dialer
                        </Link>
                    </div>
                </div>

                {/* date range */}
                <div className="mt-4 flex items-center gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto px-0.5 py-0.5">
                        {PRESETS.map((p) => (
                            <button key={p.id} onClick={() => handlePreset(p.id, p.days)}
                                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${preset === p.id ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"}`}>
                                {p.label}
                            </button>
                        ))}
                    </div>
                    {/* kept outside the scroller so its dropdown is never clipped */}
                    <DateRangeDropdown
                        active={preset === "custom"}
                        start={startDate}
                        end={endDate}
                        maxDate={istDate(0)}
                        onApply={(s, e) => { setPreset("custom"); setStartDate(s); setEndDate(e); setPage(1) }}
                    />
                </div>
                {rangeInvalid && <p className="mt-2 text-xs font-medium text-red-600">Pick a start date that is on or before the end date.</p>}
            </div>

            {/* ================= CONTENT ================= */}
            <div className="w-full space-y-5 bg-slate-50/50 px-6 py-6">
                {showSkeleton ? (
                    <div className="space-y-4">
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            {[1, 2, 3, 4, 5, 6, 7, 8].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-xl border border-slate-200 bg-white" />)}
                        </div>
                        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
                    </div>
                ) : !report ? (
                    <div className="rounded-2xl border border-slate-200 bg-white py-14 text-center">
                        <AlertTriangle className="mx-auto mb-3 text-slate-300" size={32} />
                        <h4 className="text-base font-bold text-slate-800">Couldn't load the call logs</h4>
                        <p className="mt-1 text-sm text-slate-500">Check your connection and try again.</p>
                        <button onClick={refresh} className="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-xl bg-[var(--color-primary)] px-4 py-2 text-xs font-bold text-white hover:opacity-90"><RefreshCcw size={13} /> Try again</button>
                    </div>
                ) : (
                    <div className={`space-y-5 transition-opacity ${dim ? "opacity-60" : ""}`}>
                        {loadError && (
                            <div className="flex gap-3 rounded-2xl border border-red-100 bg-red-50 p-3.5 text-sm font-medium text-red-700">
                                <AlertTriangle size={18} className="mt-0.5 shrink-0" /> The latest request failed. You are looking at the previous results.
                            </div>
                        )}
                        {report.meta.summaryTruncated && (
                            <div className="flex gap-3 rounded-2xl border border-amber-100 bg-amber-50 p-3.5">
                                <AlertTriangle size={18} className="mt-0.5 shrink-0 text-amber-600" />
                                <p className="text-sm font-medium leading-relaxed text-amber-800">This range has more than {fmtNum(report.meta.rowCap)} calls, so the totals and charts cover only the most recent {fmtNum(report.meta.rowCap)}. Pick a shorter range.</p>
                            </div>
                        )}

                        {/* ---- KPI cards ---- */}
                        {summary && (
                            <div className="grid grid-cols-2 gap-2 sm:gap-3 lg:grid-cols-4">
                                <Kpi label="Total calls" value={fmtNum(summary.totalCalls)} sub={summary.inProgress ? `${summary.inProgress} in progress / queued` : "All dial attempts"} icon={PhoneCall} tone="primary" />
                                <Kpi label="Answered" value={fmtNum(summary.answered)} sub={`${summary.pickupRate}% answered`} icon={PhoneOutgoing} tone="green" />
                                <Kpi label="Not answered" value={fmtNum(summary.notAnswered)} sub="No answer or failed" icon={PhoneMissed} tone="red" />
                                <Kpi label="Talk time" value={formatTalkTime(summary.talkSeconds)} sub={`Avg ${formatTalkTime(summary.avgCallSeconds)} per answered call`} icon={Clock} tone="blue" />
                                <Kpi label="Total cost" value={fmtInr(summary.totalCostInr)} sub="LLM + voice + speech-to-text + telephony" icon={IndianRupee} tone="amber" />
                                <Kpi label="Cost per answered call" value={fmtInr(summary.avgCostPerAnsweredCall)} sub={`Longest call ${formatTalkTime(summary.longestCallSeconds)}`} icon={Coins} tone="amber" />
                                <Kpi label="Cost per minute" value={fmtInr(summary.costPerMinute)} sub="Total cost ÷ talk minutes" icon={Coins} tone="purple" />
                                <Kpi label="Billable minutes" value={fmtNum(summary.billableMinutes)} sub="Each answered call rounded up" icon={Timer} tone="purple" />
                            </div>
                        )}

                        {/* ---- charts ---- */}
                        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                            <div className="lg:col-span-2">
                                <Card title="Calls over time" icon={BarChart3}
                                    right={
                                        <div role="radiogroup" aria-label="Chart metric" className="inline-flex rounded-xl bg-slate-100 p-1 text-[11px] font-bold">
                                            {CHART_METRICS.map((m) => (
                                                <button key={m.id} type="button" role="radio" aria-checked={chartMetric === m.id} onClick={() => setChartMetric(m.id)}
                                                    className={`cursor-pointer rounded-lg px-2.5 py-1 transition-colors ${chartMetric === m.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>
                                                    {m.label}
                                                </button>
                                            ))}
                                        </div>
                                    }>
                                    <DailyChart days={report.daily} metric={chartMetric} />
                                </Card>
                            </div>
                            <Card title="Best time to call" icon={Sun}
                                right={bestHour ? <span className="whitespace-nowrap rounded-md border border-emerald-100 bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700">{bestHour.label} · {bestHour.pickupRate}%</span> : undefined}>
                                <HourlyChart hours={report.hourly} />
                            </Card>
                        </div>

                        {/* ---- cost ---- */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                            <Card title="Where the cost goes" icon={IndianRupee}>
                                <CostByTool byTool={report.cost.byTool} total={report.summary.totalCostInr} telephonyTracked={report.cost.telephonyTracked} />
                            </Card>
                            <Card title="Cost by agent" icon={User}>
                                <BarList items={report.breakdowns.agents} empty="No calls in this range." showCost />
                            </Card>
                        </div>

                        {/* ---- breakdowns ---- */}
                        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                            <Card title="Call outcomes" icon={Activity}><BarList items={report.breakdowns.status} empty="No calls in this range." /></Card>
                            <Card title="Answered calls ended by" icon={Phone}><BarList items={report.breakdowns.endReasons} empty="No answered calls in this range." /></Card>
                            <Card title="Call mode" icon={Layers}><BarList items={report.breakdowns.mode} empty="No calls in this range." /></Card>
                        </div>

                        {/* ================= ALL CALLS ================= */}
                        <div ref={tableTopRef} className="scroll-mt-2 space-y-3">
                            <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                                <div>
                                    <h3 className="text-lg font-extrabold text-slate-800">All calls</h3>
                                    <p className="mt-0.5 text-xs text-slate-500">{total ? `Showing ${fmtNum(fromRow)}–${fmtNum(toRow)} of ${fmtNum(total)}` : "No calls match these filters"}</p>
                                </div>
                            </div>

                            {/* filter toolbar */}
                            <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-3.5">
                                <div className="flex flex-wrap items-center justify-between gap-3">
                                    <div className="relative min-w-[260px] max-w-md flex-1">
                                        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                                        <input type="text" value={searchInput} onChange={(e) => setSearchInput(e.target.value)}
                                            placeholder="Search recipient, phone, agent, batch, or admin..."
                                            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-800 placeholder-slate-400 transition focus:border-[var(--color-primary)] focus:bg-white focus:outline-none" />
                                    </div>
                                    <div className="flex flex-wrap items-center gap-2">
                                        <select value={agentFilter} onChange={(e) => changeFilter(setAgentFilter)(e.target.value)} className={selectCls}>
                                            <option value="ALL">All Voice Agents</option>
                                            {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                        </select>
                                        <select value={modeFilter} onChange={(e) => changeFilter(setModeFilter)(e.target.value)} className={selectCls}>
                                            <option value="ALL">All Modes</option>
                                            <option value="AI">AI Call</option>
                                            <option value="WEB_TEST">Web Test</option>
                                            <option value="MANUAL">Manual</option>
                                        </select>
                                    </div>
                                </div>
                                <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                                    {STATUS_TABS.map((tab) => (
                                        <button key={tab.id} type="button" onClick={() => changeFilter(setStatusFilter)(tab.id)}
                                            className={`cursor-pointer rounded-lg px-3 py-1.5 text-xs font-semibold transition ${statusFilter === tab.id ? "bg-[var(--color-primary)] text-white shadow-2xs" : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"}`}>
                                            {tab.label}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {calls.length === 0 ? (
                                <div className="flex flex-col items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-16 text-center shadow-2xs">
                                    <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-2.5"><History className="h-6 w-6 text-[var(--color-primary)]" /></div>
                                    <h3 className="text-base font-semibold text-slate-900">No call logs found</h3>
                                    <p className="mt-1 max-w-md text-sm text-slate-500">Try a longer date range, another status, or clear the search.</p>
                                </div>
                            ) : (
                                <>
                                    <div className="w-full overflow-x-auto rounded-xl border border-slate-200 bg-white shadow-2xs">
                                        <table className="w-full min-w-[980px] table-fixed border-collapse text-left">
                                            <thead>
                                                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                                                    <th className="w-[21%] px-5 py-3.5">Recipient</th>
                                                    <th className="w-[16%] px-4 py-3.5">AI Agent & Mode</th>
                                                    <th className="w-[13%] px-4 py-3.5">Initiated By</th>
                                                    <th className="w-[12%] px-4 py-3.5">Status</th>
                                                    <th className="w-[13%] px-4 py-3.5">Duration / Cost</th>
                                                    <th className="w-[13%] px-4 py-3.5">
                                                        <button onClick={toggleSort} className="inline-flex cursor-pointer items-center gap-1 font-semibold uppercase hover:text-[var(--color-primary)]" title={sortOrder === "desc" ? "Newest first" : "Oldest first"}>
                                                            Date <ArrowUpDown size={12} />
                                                        </button>
                                                    </th>
                                                    <th className="w-[12%] px-5 py-3.5 text-right">Transcript</th>
                                                </tr>
                                            </thead>
                                            <tbody className="divide-y divide-slate-100 text-sm">
                                                {calls.map((call) => (
                                                    <tr key={call.id} onClick={() => handleOpenDetails(call)} className="cursor-pointer transition hover:bg-[var(--color-primary-lighter)]/35">
                                                        <td className="px-5 py-3.5 align-top">
                                                            <div className="flex items-start gap-2.5">
                                                                <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${call.status === "COMPLETED" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"}`}><PhoneOutgoing className="h-3.5 w-3.5" /></span>
                                                                <div className="min-w-0">
                                                                    <p className="truncate font-semibold text-slate-900">{call.recipientName || "Unknown Recipient"}</p>
                                                                    <p className="font-mono text-xs text-slate-500">{call.recipientPhone}</p>
                                                                    {call.batchName && <span className="mt-1 inline-flex max-w-full items-center gap-1 truncate rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600"><Layers className="h-2.5 w-2.5" />{call.batchName}</span>}
                                                                </div>
                                                            </div>
                                                        </td>
                                                        <td className="px-4 py-3.5 align-top">
                                                            <div className="flex items-center gap-2">
                                                                <img src="/taskbot.png" alt="Agent" className="h-5 w-5 shrink-0 rounded object-contain" />
                                                                <span className="truncate text-xs font-semibold text-slate-800">{call.agent?.name || "Default Agent"}</span>
                                                            </div>
                                                            <span className="mt-1 inline-block rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">{call.mode}</span>
                                                        </td>
                                                        <td className="px-4 py-3.5 align-top text-xs text-slate-600">
                                                            <div className="flex items-center gap-1.5 truncate font-medium text-slate-700"><User className="h-3.5 w-3.5 shrink-0 text-slate-400" /><span className="truncate">{call.initiatedByAdminName || "Admin"}</span></div>
                                                            {call.externalCustomerId && <span className="mt-1 inline-block rounded bg-[var(--color-primary-lighter)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-primary)]">CRM Lead Linked</span>}
                                                        </td>
                                                        <td className="px-4 py-3.5 align-top">{getStatusBadge(call.status)}</td>
                                                        <td className="px-4 py-3.5 align-top">
                                                            <p className="font-mono text-xs font-semibold text-slate-800">{call.durationSec ? `${call.durationSec}s` : "—"}</p>
                                                            <EndBadge notes={call.notes} />
                                                            <p className="mt-0.5 flex items-center gap-0.5 font-mono text-[11px] text-slate-500"><IndianRupee className="h-2.5 w-2.5" />{Number(call.estimatedCostInr || 0).toFixed(3)}</p>
                                                        </td>
                                                        <td className="px-4 py-3.5 align-top text-xs text-slate-500">
                                                            <p className="font-medium text-slate-700">{new Date(call.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                                                            <p className="mt-0.5 text-[11px] text-slate-400">{new Date(call.createdAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
                                                        </td>
                                                        <td className="px-5 py-3.5 text-right align-top" onClick={(e) => e.stopPropagation()}>
                                                            <button type="button" onClick={() => handleOpenDetails(call)} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]">
                                                                <FileText className="h-3.5 w-3.5" />{call.turnCount > 0 ? `${call.turnCount} turns` : "View"}
                                                            </button>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>

                                    {/* pagination */}
                                    <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
                                        <label className="flex items-center gap-2 text-xs font-medium text-slate-500">
                                            Rows per page
                                            <select value={limit} onChange={(e) => { setLimit(Number(e.target.value)); setPage(1) }} className="cursor-pointer rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold outline-none focus:border-[var(--color-primary)]">
                                                {PAGE_SIZE_OPTIONS.map((n) => <option key={n} value={n}>{n}</option>)}
                                            </select>
                                        </label>
                                        <div className="flex items-center gap-1.5">
                                            <button onClick={() => goToPage(page - 1)} disabled={!pagination?.hasPrev || isFetching} aria-label="Previous page" className="cursor-pointer rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronLeft size={16} /></button>
                                            {pageNumbers.map((n) => (
                                                <button key={n} onClick={() => goToPage(n)} disabled={isFetching}
                                                    className={`min-w-[34px] cursor-pointer rounded-lg border px-2 py-1.5 text-xs font-bold transition-colors ${n === page ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}>{n}</button>
                                            ))}
                                            <button onClick={() => goToPage(page + 1)} disabled={!pagination?.hasNext || isFetching} aria-label="Next page" className="cursor-pointer rounded-lg border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-40"><ChevronRight size={16} /></button>
                                        </div>
                                        <p className="text-xs font-medium text-slate-400">Page {page} of {fmtNum(totalPages)}</p>
                                    </div>
                                </>
                            )}
                        </div>

                        <p className="pb-2 text-center text-[11px] text-slate-400">
                            Updated {new Date(report.meta.generatedAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                            {" · "}Costs are estimates (see the cost card for what is included)
                        </p>
                    </div>
                )}
            </div>

            {/* ================= CALL TRANSCRIPT & DETAILS DIALOG ================= */}
            {selectedCall && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]" onClick={() => setSelectedCall(null)}>
                    <div className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                            <div className="flex min-w-0 items-center gap-3">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5"><img src="/taskbot.png" alt="Agent" className="h-full w-full object-contain" /></div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="truncate text-base font-semibold text-slate-900">{selectedCall.recipientName || selectedCall.recipientPhone}</h3>
                                        {getStatusBadge(selectedCall.status)}
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {selectedCall.recipientPhone} · Agent: <span className="font-semibold text-slate-700">{selectedCall.agent?.name || "Default"}</span> · {selectedCall.durationSec ? `${selectedCall.durationSec}s` : "0s"} · {fmtInr(selectedCall.estimatedCostInr)}
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-1.5">
                                <button type="button" onClick={() => handleCopyTranscript(selectedCall)} title="Copy transcript" className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]"><Copy className="h-3.5 w-3.5" />Copy</button>
                                <button type="button" onClick={() => setSelectedCall(null)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700"><X className="h-5 w-5" /></button>
                            </div>
                        </div>

                        <div className="grid grid-cols-2 gap-3 border-b border-slate-200 bg-white px-6 py-3 text-xs sm:grid-cols-4">
                            <div><span className="block text-slate-400">Initiated By</span><span className="font-semibold text-slate-800">{selectedCall.initiatedByAdminName || "Admin"}</span></div>
                            <div><span className="block text-slate-400">Call Mode</span><span className="font-mono font-semibold text-slate-800">{selectedCall.mode}</span></div>
                            <div><span className="block text-slate-400">Batch / Campaign</span><span className="font-semibold text-slate-800">{selectedCall.batchName || "Single Call"}</span></div>
                            <div><span className="block text-slate-400">Started At</span><span className="font-semibold text-slate-800">{new Date(selectedCall.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
                        </div>

                        {/* cost of this call, per tool */}
                        <div className="border-b border-slate-200 bg-white px-6 py-3">
                            <p className="mb-2 text-[11px] font-semibold text-slate-500">Cost of this call</p>
                            {(() => {
                                const t = callTools(selectedCall)
                                const noTelephony = selectedCall.telephonyCostInr === null || selectedCall.telephonyCostInr === undefined
                                return (
                                    <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                                        {TOOLS.filter((x) => x.key !== "other" || t.other > 0).map((x) => (
                                            <div key={x.key} className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                                                <span className="flex items-center gap-1 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-sm" style={{ background: x.color }} />{x.label}</span>
                                                <span className="mt-0.5 block font-mono font-bold text-slate-800">
                                                    {x.key === "telephony" && noTelephony ? "—" : fmtInr(t[x.key])}
                                                </span>
                                            </div>
                                        ))}
                                        <div className="rounded-lg border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] px-2.5 py-2">
                                            <span className="text-[10px] text-slate-500">Total</span>
                                            <span className="mt-0.5 block font-mono font-bold text-slate-900">{fmtInr(selectedCall.estimatedCostInr)}</span>
                                        </div>
                                    </div>
                                )
                            })()}
                        </div>

                        {selectedCall.notes && (
                            <div className="flex items-start gap-2 border-b border-slate-200 bg-white px-6 py-2.5 text-xs">
                                <span className="shrink-0 font-semibold text-slate-500">How it ended:</span>
                                <span className="font-medium text-slate-800">{selectedCall.notes}</span>
                            </div>
                        )}

                        {(selectedCall.summary || selectedCall.recordingUrl) && (
                            <div className="space-y-2.5 border-b border-slate-200 bg-slate-50/70 px-6 py-3.5">
                                {selectedCall.summary && <p className="text-xs text-slate-700"><span className="font-semibold text-slate-900">Summary: </span>{selectedCall.summary}</p>}
                                {selectedCall.recordingUrl && (
                                    <div>
                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">Call Recording</span>
                                        <audio controls src={selectedCall.recordingUrl} className="h-9 w-full" />
                                    </div>
                                )}
                            </div>
                        )}

                        <div className="max-h-[50vh] space-y-3 overflow-y-auto bg-slate-50/40 p-6">
                            {loadingDetailId === selectedCall.id ? (
                                <div className="flex items-center justify-center gap-2 py-10 text-xs text-slate-500"><Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />Loading full transcript...</div>
                            ) : !selectedCall.transcript || selectedCall.transcript.length === 0 ? (
                                <div className="py-12 text-center">
                                    <History className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                                    <p className="text-sm font-semibold text-slate-700">No transcript recorded</p>
                                    <p className="mt-1 text-xs text-slate-500">Calls that ended before conversation started do not contain transcript turns.</p>
                                </div>
                            ) : (
                                selectedCall.transcript.map((turn, idx) => {
                                    const isAssistant = turn.role === "assistant"
                                    return (
                                        <div key={idx} className={`flex items-start gap-2.5 ${isAssistant ? "justify-start" : "justify-end"}`}>
                                            {isAssistant && <img src="/taskbot.png" alt="AI" className="mt-0.5 h-7 w-7 shrink-0 rounded-full border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] object-contain p-1" />}
                                            <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${isAssistant ? "rounded-tl-sm border border-slate-200 bg-white text-slate-800" : "rounded-tr-sm bg-[var(--color-primary)] text-white"}`}>
                                                <div className="mb-0.5 flex items-center justify-between gap-4">
                                                    <span className={`text-[10px] font-bold uppercase ${isAssistant ? "text-[var(--color-primary)]" : "text-[var(--color-primary-light)]"}`}>{isAssistant ? "AI Agent" : "Recipient"}</span>
                                                    {turn.ts && <span className={`text-[10px] ${isAssistant ? "text-slate-400" : "text-[var(--color-primary-light)]"}`}>{new Date(turn.ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>}
                                                </div>
                                                <p className="leading-relaxed">{turn.text}</p>
                                            </div>
                                        </div>
                                    )
                                })
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}