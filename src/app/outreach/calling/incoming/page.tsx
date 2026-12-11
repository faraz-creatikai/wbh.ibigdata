"use client"

import React, { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import {
    ArrowLeft,
    ArrowRight,
    Plus,
    Pencil,
    Trash2,
    Loader2,
    AlertCircle,
    X,
    RefreshCcw,
    Search,
    Info,
    PhoneIncoming,
    PhoneForwarded,
    PhoneOff,
    PhoneMissed,
    PhoneCall,
} from "lucide-react"

import {
    getOutreachIncomingNumbers,
    createOutreachIncomingNumber,
    updateOutreachIncomingNumber,
    deleteOutreachIncomingNumber,
    getOutreachIncomingLogs,
} from "@/store/outreachcalling/outreachcalling"
import {
    OutreachIncomingNumber,
    OutreachIncomingCallLog,
} from "@/store/outreachcalling/outreachcalling.interface"

// =====================================================================
// MAX NUMBERS PER TENANT  <-- change this to allow more / fewer numbers (UI limit only)
// =====================================================================
const MAX_FORWARD_NUMBERS = 5

const LOG_PAGE_SIZE = 50
const LOG_REFRESH_MS = 30000

// ---------------------------------------------------------------------------
// helpers
// ---------------------------------------------------------------------------
const strip = (v: string) => v.replace(/[\s()-]/g, "")

// Returns the normalized "+digits" value or an error message
const validateNumber = (raw: string): { value?: string; error?: string } => {
    const v = strip(raw)
    if (!v) return { error: "Enter a phone number" }
    if (!/^\+?\d+$/.test(v)) return { error: "Use digits only, with an optional + at the start" }
    const digits = v.replace("+", "")
    if (digits.length < 8 || digits.length > 15) return { error: "Must be 8 to 15 digits including the country code" }
    if (!v.startsWith("+") && digits.length <= 10) return { error: "Add the country code, e.g. +91 98765 43210" }
    return { value: `+${digits}` }
}

const prettyNumber = (v?: string | null) => {
    if (!v) return "-"
    const d = v.replace(/\D/g, "")
    if (v.startsWith("+91") && d.length === 12) return `+91 ${d.slice(2, 7)} ${d.slice(7)}`
    return v
}

// Plivo gives the caller as plain digits (e.g. 919876543210)
const formatCaller = (raw?: string | null) => (raw && /^\d{8,}$/.test(raw) ? prettyNumber(`+${raw}`) : raw || "Unknown")

const timeAgo = (iso: string) => {
    const s = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000))
    if (s < 60) return "Just now"
    const m = Math.floor(s / 60)
    if (m < 60) return `${m} min ago`
    const h = Math.floor(m / 60)
    if (h < 24) return `${h} h ago`
    const d = Math.floor(h / 24)
    if (d < 7) return `${d} d ago`
    return new Date(iso).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })
}

const fullDate = (iso: string) =>
    new Date(iso).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

const formatDuration = (sec?: number | null) => {
    if (!sec || sec <= 0) return "-"
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return m > 0 ? `${m}m ${s}s` : `${s}s`
}

const AVATAR_COLORS = [
    ["#e0f2fe", "var(--color-primary)"],
    ["#fce7f3", "#db2777"],
    ["#d1fae5", "#059669"],
    ["#ede9fe", "#7c3aed"],
    ["#fef3c7", "#d97706"],
]
const Avatar = ({ name, className = "h-11 w-11 text-sm" }: { name: string; className?: string }) => {
    const initials = (name || "?").split(" ").map((w) => w[0]).slice(0, 2).join("").toUpperCase()
    const [bg, fg] = AVATAR_COLORS[(name?.charCodeAt(0) ?? 0) % AVATAR_COLORS.length]
    return (
        <div className={`${className} flex shrink-0 items-center justify-center rounded-xl font-bold`} style={{ background: bg, color: fg }}>
            {initials}
        </div>
    )
}

type Tone = "emerald" | "amber" | "slate" | "sky"
const TONES: Record<Tone, { chip: string; icon: string }> = {
    emerald: { chip: "bg-emerald-50 text-emerald-700 border-emerald-200", icon: "bg-emerald-50 text-emerald-600" },
    amber: { chip: "bg-amber-50 text-amber-700 border-amber-200", icon: "bg-amber-50 text-amber-600" },
    slate: { chip: "bg-slate-100 text-slate-600 border-slate-200", icon: "bg-slate-100 text-slate-500" },
    sky: { chip: "bg-sky-50 text-sky-700 border-sky-200", icon: "bg-sky-50 text-sky-600" },
}

const DIAL_REASON: Record<string, string> = {
    "no-answer": "No answer",
    timeout: "No answer",
    busy: "Line busy",
    failed: "Call failed",
    cancel: "Caller hung up",
}

const outcomeMeta = (l: OutreachIncomingCallLog): { label: string; tone: Tone; Icon: React.ElementType } => {
    switch (l.outcome) {
        case "ANSWERED":
            return { label: "Answered", tone: "emerald", Icon: PhoneIncoming }
        case "NOT_ANSWERED":
            return { label: DIAL_REASON[(l.dialStatus || "").toLowerCase()] || "Not answered", tone: "amber", Icon: PhoneMissed }
        case "REJECTED":
            return { label: "Not forwarded", tone: "slate", Icon: PhoneOff }
        case "RINGING":
            return { label: "Ringing", tone: "sky", Icon: PhoneCall }
        default:
            return { label: "Caller hung up", tone: "slate", Icon: PhoneMissed }
    }
}

type LogFilter = "all" | "answered" | "missed" | "notForwarded"
const matchesFilter = (l: OutreachIncomingCallLog, f: LogFilter) => {
    if (f === "answered") return l.outcome === "ANSWERED"
    if (f === "missed") return l.outcome === "NOT_ANSWERED" || l.outcome === "DROPPED"
    if (f === "notForwarded") return l.outcome === "REJECTED"
    return true
}

// ---------------------------------------------------------------------------
// small UI pieces
// ---------------------------------------------------------------------------
function Switch({ checked, onChange, disabled, label }: { checked: boolean; onChange: () => void; disabled?: boolean; label: string }) {
    return (
        <button
            type="button"
            role="switch"
            aria-checked={checked}
            aria-label={label}
            disabled={disabled}
            onClick={onChange}
            className={`relative h-6 w-11 shrink-0 rounded-full transition-colors disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer ${checked ? "bg-emerald-500" : "bg-slate-300"}`}
        >
            <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-5" : ""}`} />
        </button>
    )
}

function Modal({
    open,
    title,
    subtitle,
    onClose,
    busy,
    children,
    footer,
}: {
    open: boolean
    title: string
    subtitle?: string
    onClose: () => void
    busy?: boolean
    children?: React.ReactNode
    footer: React.ReactNode
}) {
    useEffect(() => {
        if (!open) return
        const esc = (e: KeyboardEvent) => {
            if (e.key === "Escape" && !busy) onClose()
        }
        document.addEventListener("keydown", esc)
        return () => document.removeEventListener("keydown", esc)
    }, [open, busy, onClose])

    if (!open) return null
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onMouseDown={() => !busy && onClose()}>
            <div
                role="dialog"
                aria-modal="true"
                aria-label={title}
                onMouseDown={(e) => e.stopPropagation()}
                className="flex max-h-[90vh] w-full max-w-md flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
            >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                        <h3 className="text-base font-extrabold text-slate-900">{title}</h3>
                        {subtitle && <p className="mt-0.5 text-xs text-slate-500">{subtitle}</p>}
                    </div>
                    <button type="button" aria-label="Close" disabled={busy} onClick={onClose} className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                        <X size={18} />
                    </button>
                </div>
                {children && <div className="space-y-4 overflow-y-auto p-5">{children}</div>}
                <div className="flex justify-end gap-2 border-t border-slate-100 bg-slate-50/60 px-5 py-3">{footer}</div>
            </div>
        </div>
    )
}

const GhostBtn = ({ children, onClick, disabled }: { children: React.ReactNode; onClick: () => void; disabled?: boolean }) => (
    <button type="button" disabled={disabled} onClick={onClick} className="rounded-xl px-4 py-2 text-xs font-bold text-slate-600 hover:bg-slate-200/60 disabled:opacity-50 cursor-pointer">
        {children}
    </button>
)

const PrimaryBtn = ({
    children,
    onClick,
    busy,
    disabled,
    danger,
    submit,
    formId,
}: {
    children: React.ReactNode
    onClick?: () => void
    busy?: boolean
    disabled?: boolean
    danger?: boolean
    submit?: boolean
    formId?: string
}) => (
    <button
        type={submit ? "submit" : "button"}
        form={formId}
        onClick={onClick}
        disabled={busy || disabled}
        className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-xs font-bold text-white disabled:opacity-40 cursor-pointer disabled:cursor-default ${danger ? "bg-red-600 hover:bg-red-700" : "bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)]"}`}
    >
        {busy && <Loader2 size={13} className="animate-spin" />}
        {children}
    </button>
)

const NumberTile = ({ label, item, tone }: { label: string; item?: OutreachIncomingNumber | null; tone: "muted" | "active" }) => (
    <div className={`min-w-0 flex-1 rounded-xl border px-3 py-2.5 ${tone === "active" ? "border-emerald-200 bg-emerald-50/60" : "border-slate-200 bg-slate-50"}`}>
        <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{label}</p>
        {item ? (
            <>
                <p className="mt-0.5 truncate text-sm font-extrabold text-slate-900">{item.name}</p>
                <p className="truncate text-xs text-slate-500">{prettyNumber(item.number)}</p>
            </>
        ) : (
            <p className="mt-0.5 text-sm font-bold text-slate-400">Forwarding off</p>
        )}
    </div>
)

// ---------------------------------------------------------------------------
// add / edit dialog
// ---------------------------------------------------------------------------
function NumberFormDialog({
    mode,
    item,
    numbers,
    activeItem,
    busy,
    onClose,
    onSubmit,
}: {
    mode: "add" | "edit"
    item?: OutreachIncomingNumber
    numbers: OutreachIncomingNumber[]
    activeItem: OutreachIncomingNumber | null
    busy: boolean
    onClose: () => void
    onSubmit: (v: { name: string; number: string; isActive: boolean }) => void
}) {
    const [name, setName] = useState(item?.name || "")
    const [number, setNumber] = useState(item?.number || "")
    const [makeActive, setMakeActive] = useState(mode === "add" ? !activeItem : false)
    const [touched, setTouched] = useState(false)

    const check = validateNumber(number)
    const nameErr = name.trim().length < 2 ? "Enter a name (at least 2 characters)" : null
    const dup = !!check.value && numbers.some((n) => n.id !== item?.id && n.number === check.value)
    const numErr = check.error || (dup ? "This number is already in your list" : null)

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        setTouched(true)
        if (nameErr || numErr) return
        onSubmit({ name: name.trim(), number: check.value!, isActive: makeActive })
    }

    const fieldCls = (err: boolean) =>
        `mt-1.5 w-full rounded-xl border bg-slate-50 px-3 py-2.5 text-sm font-semibold text-slate-900 placeholder:font-normal placeholder:text-slate-400 transition focus:bg-white focus:outline-none ${err ? "border-red-300 focus:border-red-400" : "border-slate-200 focus:border-[var(--color-primary)]"}`

    return (
        <Modal
            open
            title={mode === "add" ? "Add forwarding number" : "Edit number"}
            subtitle={mode === "add" ? "Save a phone that can receive customer callbacks" : "Changes apply from the next callback"}
            onClose={onClose}
            busy={busy}
            footer={
                <>
                    <GhostBtn onClick={onClose} disabled={busy}>Cancel</GhostBtn>
                    <PrimaryBtn submit formId="number-form" busy={busy}>
                        {mode === "add" ? "Add number" : "Save changes"}
                    </PrimaryBtn>
                </>
            }
        >
            <form id="number-form" onSubmit={submit} className="space-y-4">
                <div>
                    <label htmlFor="fwd-name" className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Name</label>
                    <input id="fwd-name" autoFocus maxLength={40} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Rahul - Sales desk" className={fieldCls(touched && !!nameErr)} />
                    {touched && nameErr ? (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600"><AlertCircle size={12} /> {nameErr}</p>
                    ) : (
                        <p className="mt-1 text-[11px] text-slate-400">Whose phone is this? Shown in your call log.</p>
                    )}
                </div>

                <div>
                    <label htmlFor="fwd-number" className="text-[11px] font-bold uppercase tracking-wide text-slate-500">Phone number</label>
                    <input id="fwd-number" type="tel" inputMode="tel" value={number} onChange={(e) => setNumber(e.target.value)} placeholder="+91 98765 43210" className={fieldCls(touched && !!numErr)} />
                    {touched && numErr ? (
                        <p className="mt-1 flex items-center gap-1 text-[11px] font-semibold text-red-600"><AlertCircle size={12} /> {numErr}</p>
                    ) : (
                        <p className="mt-1 text-[11px] text-slate-400">Include the country code.</p>
                    )}
                </div>

                {mode === "add" && (
                    <div className="rounded-xl border border-slate-200 p-3">
                        <div className="flex items-center justify-between gap-3">
                            <div>
                                <p className="text-sm font-bold text-slate-900">Make this the active number</p>
                                <p className="text-xs text-slate-500">Callbacks will ring this phone</p>
                            </div>
                            <Switch checked={makeActive} onChange={() => setMakeActive((v) => !v)} label="Make active" />
                        </div>
                        {makeActive && activeItem && (
                            <p className="mt-2.5 flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] font-medium text-amber-800">
                                <Info size={13} className="mt-px shrink-0" />
                                <span>Replaces <b>{activeItem.name}</b> ({prettyNumber(activeItem.number)}) as the active number.</span>
                            </p>
                        )}
                    </div>
                )}

                {mode === "edit" && item?.isActive && (
                    <p className="flex items-start gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-2 text-[11px] font-medium text-emerald-800">
                        <Info size={13} className="mt-px shrink-0" />
                        <span>This is your active number, so new callbacks use the updated details right away.</span>
                    </p>
                )}
            </form>
        </Modal>
    )
}

// ---------------------------------------------------------------------------
// page
// ---------------------------------------------------------------------------
export default function IncomingForwardPage() {
    const [tab, setTab] = useState<"numbers" | "logs">("numbers")

    const [numbers, setNumbers] = useState<OutreachIncomingNumber[]>([])
    const [numbersLoading, setNumbersLoading] = useState(true)
    const [numbersError, setNumbersError] = useState<string | null>(null)

    const [logs, setLogs] = useState<OutreachIncomingCallLog[]>([])
    const [logsLoading, setLogsLoading] = useState(true)
    const [logsError, setLogsError] = useState<string | null>(null)
    const [logLimit, setLogLimit] = useState(LOG_PAGE_SIZE)
    const [logFilter, setLogFilter] = useState<LogFilter>("all")
    const [logQuery, setLogQuery] = useState("")
    const [refreshing, setRefreshing] = useState(false)

    const [busy, setBusy] = useState(false)
    const [form, setForm] = useState<{ mode: "add" | "edit"; item?: OutreachIncomingNumber } | null>(null)
    const [deleteTarget, setDeleteTarget] = useState<OutreachIncomingNumber | null>(null)
    const [switchTarget, setSwitchTarget] = useState<{ item: OutreachIncomingNumber; turnOn: boolean } | null>(null)

    const activeItem = useMemo(() => numbers.find((n) => n.isActive) || null, [numbers])
    const atLimit = numbers.length >= MAX_FORWARD_NUMBERS

    const loadNumbers = useCallback(async (silent = false) => {
        if (!silent) setNumbersLoading(true)
        const res = await getOutreachIncomingNumbers()
        if (res.success) {
            setNumbers(res.data || [])
            setNumbersError(null)
        } else if (!silent) {
            setNumbersError(res.message || "Could not load your numbers")
        }
        setNumbersLoading(false)
    }, [])

    const loadLogs = useCallback(async (limit: number, silent = false) => {
        if (silent) setRefreshing(true)
        else setLogsLoading(true)
        const res = await getOutreachIncomingLogs(limit)
        if (res.success) {
            setLogs(res.data || [])
            setLogsError(null)
        } else if (!silent) {
            setLogsError(res.message || "Could not load the call log")
        }
        setLogsLoading(false)
        setRefreshing(false)
    }, [])

    useEffect(() => {
        loadNumbers()
    }, [loadNumbers])

    useEffect(() => {
        loadLogs(logLimit)
    }, [logLimit, loadLogs])

    // keep the log fresh while it is on screen
    useEffect(() => {
        if (tab !== "logs") return
        const t = setInterval(() => {
            if (!document.hidden) loadLogs(logLimit, true)
        }, LOG_REFRESH_MS)
        return () => clearInterval(t)
    }, [tab, logLimit, loadLogs])

    // ---- actions ----
    const handleFormSubmit = async (v: { name: string; number: string; isActive: boolean }) => {
        if (!form) return
        setBusy(true)
        const res =
            form.mode === "add"
                ? await createOutreachIncomingNumber(v)
                : await updateOutreachIncomingNumber(form.item!.id, { name: v.name, number: v.number })
        setBusy(false)
        if (!res.success) {
            toast.error(res.message || "Could not save")
            return
        }
        toast.success(form.mode === "add" ? "Number added" : "Number updated")
        setForm(null)
        loadNumbers(true)
    }

    const handleDelete = async () => {
        if (!deleteTarget) return
        setBusy(true)
        const res = await deleteOutreachIncomingNumber(deleteTarget.id)
        setBusy(false)
        if (!res.success) {
            toast.error(res.message || "Could not delete")
            return
        }
        toast.success("Number deleted")
        setDeleteTarget(null)
        loadNumbers(true)
    }

    const handleSwitch = async () => {
        if (!switchTarget) return
        setBusy(true)
        const res = await updateOutreachIncomingNumber(switchTarget.item.id, { isActive: switchTarget.turnOn })
        setBusy(false)
        if (!res.success) {
            toast.error(res.message || "Could not update")
            return
        }
        toast.success(switchTarget.turnOn ? `Forwarding to ${switchTarget.item.name}` : "Forwarding turned off")
        setSwitchTarget(null)
        loadNumbers(true)
    }

    // ---- log views ----
    const stats = useMemo(
        () => ({
            total: logs.length,
            answered: logs.filter((l) => matchesFilter(l, "answered")).length,
            missed: logs.filter((l) => matchesFilter(l, "missed")).length,
            notForwarded: logs.filter((l) => matchesFilter(l, "notForwarded")).length,
        }),
        [logs]
    )

    const visibleLogs = useMemo(() => {
        const q = logQuery.trim().toLowerCase()
        return logs.filter((l) => {
            if (!matchesFilter(l, logFilter)) return false
            if (!q) return true
            return (
                (l.callerName || "").toLowerCase().includes(q) ||
                (l.fromNumber || "").includes(q.replace(/\D/g, "") || "\u0000") ||
                (l.forwardedToName || "").toLowerCase().includes(q)
            )
        })
    }, [logs, logFilter, logQuery])

    const FILTERS: { id: LogFilter; label: string; count: number }[] = [
        { id: "all", label: "All", count: stats.total },
        { id: "answered", label: "Answered", count: stats.answered },
        { id: "missed", label: "Missed", count: stats.missed },
        { id: "notForwarded", label: "Not forwarded", count: stats.notForwarded },
    ]

    // =========================================================================
    return (
        <div className="mx-auto w-full max-w-[1400px] bg-white rounded-2xl overflow-hidden space-y-5 p-4 text-slate-900 sm:p-6">
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

            {/* HEADER */}
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                    <Link href="/outreach/calling" aria-label="Back to calling" className="rounded-lg border border-slate-200 bg-white p-2 text-slate-500 hover:border-[var(--color-primary-light)] hover:text-[var(--color-primary)]">
                        <ArrowLeft size={17} />
                    </Link>
                    <div>
                        <h1 className="text-lg font-extrabold text-[var(--color-primary)] sm:text-xl">Incoming calls</h1>
                        <p className="text-xs font-medium text-slate-500">When a customer calls back, ring one of your own phones</p>
                    </div>
                </div>
                <button
                    type="button"
                    disabled={atLimit || numbersLoading}
                    onClick={() => setForm({ mode: "add" })}
                    title={atLimit ? `You can save up to ${MAX_FORWARD_NUMBERS} numbers. Delete one to add another.` : "Add a number"}
                    className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[var(--color-primary-dark)] disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
                >
                    <Plus size={15} />
                    Add number
                    <span className="rounded-md bg-white/20 px-1.5 py-0.5 text-[10px]">{numbers.length}/{MAX_FORWARD_NUMBERS}</span>
                </button>
            </div>

            {/* STATUS HERO */}
            {numbersLoading ? (
                <div className="h-24 animate-pulse rounded-2xl border border-slate-200 bg-white" />
            ) : activeItem ? (
                <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-white p-5">
                    <span className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                        <PhoneForwarded size={22} />
                        <span className="absolute -right-1 -top-1 flex h-3 w-3">
                            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
                            <span className="relative inline-flex h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                        </span>
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-slate-900">Forwarding is on</p>
                        <p className="truncate text-xs text-slate-600">
                            Callbacks ring <b className="text-slate-900">{activeItem.name}</b> · {prettyNumber(activeItem.number)}
                        </p>
                    </div>
                    <button type="button" onClick={() => setSwitchTarget({ item: activeItem, turnOn: false })} className="shrink-0 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-600 hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer">
                        Turn off
                    </button>
                </div>
            ) : (
                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-5">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                        <PhoneOff size={22} />
                    </span>
                    <div className="min-w-0 flex-1">
                        <p className="text-sm font-extrabold text-slate-900">Forwarding is off</p>
                        <p className="text-xs text-slate-500">
                            {numbers.length > 0 ? "No number is active. Switch one on below so callbacks reach you." : "Callbacks to your calling number are not answered. Add a number to start."}
                        </p>
                    </div>
                </div>
            )}

            {/* TABS */}
            <div className="flex gap-1 border-b border-slate-200">
                {(
                    [
                        { id: "numbers", label: "Numbers", count: numbers.length },
                        { id: "logs", label: "Call log", count: stats.total },
                    ] as const
                ).map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        onClick={() => setTab(t.id)}
                        className={`-mb-px flex items-center gap-2 border-b-2 px-4 py-2.5 text-sm font-bold transition cursor-pointer ${tab === t.id ? "border-[var(--color-primary)] text-[var(--color-primary)]" : "border-transparent text-slate-500 hover:text-slate-800"}`}
                    >
                        {t.label}
                        <span className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${tab === t.id ? "bg-[var(--color-primary-lighter)] text-[var(--color-primary)]" : "bg-slate-100 text-slate-500"}`}>{t.count}</span>
                    </button>
                ))}
            </div>

            {/* ============================ NUMBERS TAB ============================ */}
            {tab === "numbers" && (
                <div className="space-y-4">
                    {numbersError ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                            <AlertCircle className="mx-auto mb-2 text-red-500" size={26} />
                            <p className="text-sm font-bold text-red-700">{numbersError}</p>
                            <button type="button" onClick={() => loadNumbers()} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer">
                                <RefreshCcw size={13} /> Try again
                            </button>
                        </div>
                    ) : numbersLoading ? (
                        <div className="space-y-3">
                            {[1, 2, 3].map((i) => <div key={i} className="h-[76px] animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
                        </div>
                    ) : numbers.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                            <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--color-primary-lighter)] text-[var(--color-primary)]">
                                <PhoneIncoming size={26} />
                            </span>
                            <h3 className="text-base font-extrabold text-slate-900">No forwarding numbers yet</h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
                                Add the phone that should ring when a customer calls your calling number back. You can save up to {MAX_FORWARD_NUMBERS} and choose which one is active.
                            </p>
                            <button type="button" onClick={() => setForm({ mode: "add" })} className="mt-5 inline-flex items-center gap-2 rounded-xl bg-[var(--color-primary)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--color-primary-dark)] cursor-pointer">
                                <Plus size={15} /> Add your first number
                            </button>
                        </div>
                    ) : (
                        <>
                            {/* capacity */}
                            <div className="flex items-center justify-between gap-3">
                                <p className="text-xs font-semibold text-slate-500">
                                    {numbers.length} of {MAX_FORWARD_NUMBERS} numbers used · only one can be active
                                </p>
                                <div className="flex gap-1" aria-hidden>
                                    {Array.from({ length: MAX_FORWARD_NUMBERS }).map((_, i) => (
                                        <span key={i} className={`h-1.5 w-6 rounded-full ${i < numbers.length ? "bg-[var(--color-primary)]" : "bg-slate-200"}`} />
                                    ))}
                                </div>
                            </div>

                            <ul className="space-y-2.5">
                                {numbers.map((n) => (
                                    <li key={n.id} className={`flex items-center gap-3 rounded-2xl border p-4 transition sm:gap-4 ${n.isActive ? "border-emerald-300 bg-emerald-50/40 ring-1 ring-emerald-200" : "border-slate-200 bg-white hover:border-slate-300"}`}>
                                        <Avatar name={n.name} />
                                        <div className="min-w-0 flex-1">
                                            <div className="flex items-center gap-2">
                                                <p className="truncate text-sm font-extrabold text-slate-900">{n.name}</p>
                                                {n.isActive && (
                                                    <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold text-white">
                                                        <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> ACTIVE
                                                    </span>
                                                )}
                                            </div>
                                            <p className="mt-0.5 text-xs font-medium tabular-nums text-slate-500">{prettyNumber(n.number)}</p>
                                        </div>

                                        <div className="flex items-center gap-1">
                                            <button type="button" aria-label={`Edit ${n.name}`} title="Edit" onClick={() => setForm({ mode: "edit", item: n })} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer">
                                                <Pencil size={15} />
                                            </button>
                                            <button type="button" aria-label={`Delete ${n.name}`} title="Delete" onClick={() => setDeleteTarget(n)} className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer">
                                                <Trash2 size={15} />
                                            </button>
                                        </div>

                                        <div className="flex items-center gap-2.5 border-l border-slate-200 pl-3 sm:pl-4">
                                            <span className={`hidden w-14 text-right text-[11px] font-bold sm:block ${n.isActive ? "text-emerald-700" : "text-slate-400"}`}>{n.isActive ? "Receiving" : "Off"}</span>
                                            <Switch checked={n.isActive} onChange={() => setSwitchTarget({ item: n, turnOn: !n.isActive })} label={`${n.isActive ? "Turn off" : "Turn on"} ${n.name}`} />
                                        </div>
                                    </li>
                                ))}
                            </ul>

                            {atLimit && (
                                <p className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-800">
                                    <Info size={14} className="shrink-0" /> You have reached the limit of {MAX_FORWARD_NUMBERS} numbers. Delete one to add another.
                                </p>
                            )}
                        </>
                    )}

                    {/* how it works */}
                    <div className="rounded-2xl border border-slate-200 bg-white p-5">
                        <h2 className="flex items-center gap-2 text-sm font-extrabold text-slate-900">
                            <Info size={15} className="text-[var(--color-primary)]" /> How it works
                        </h2>
                        <ol className="mt-3 space-y-2.5">
                            {[
                                "A customer calls back the number your AI agent called them from.",
                                "We match them to your recent outreach call, so the callback comes to your team.",
                                "The active number rings for up to 30 seconds. With no active number, the call is not answered.",
                            ].map((t, i) => (
                                <li key={i} className="flex items-start gap-3 text-xs text-slate-600">
                                    <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-lighter)] text-[11px] font-bold text-[var(--color-primary)]">{i + 1}</span>
                                    <span className="pt-0.5">{t}</span>
                                </li>
                            ))}
                        </ol>
                        <p className="mt-4 text-[11px] text-slate-400">
                            Only people your agent called in the last 90 days are forwarded. A forwarded call uses call minutes on both legs while it is connected.
                        </p>
                    </div>
                </div>
            )}

            {/* ============================ LOG TAB ============================ */}
            {tab === "logs" && (
                <div className="space-y-4">
                    {/* stats */}
                    <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                        {[
                            { label: "Total callbacks", value: stats.total, cls: "text-slate-900" },
                            { label: "Answered", value: stats.answered, cls: "text-emerald-600" },
                            { label: "Missed", value: stats.missed, cls: "text-amber-600" },
                            { label: "Not forwarded", value: stats.notForwarded, cls: "text-slate-500" },
                        ].map((s) => (
                            <div key={s.label} className="rounded-xl border border-slate-200 bg-white px-3.5 py-3">
                                <p className={`text-xl font-extrabold ${s.cls}`}>{s.value}</p>
                                <p className="text-[11px] font-medium text-slate-500">{s.label}</p>
                            </div>
                        ))}
                    </div>

                    {/* toolbar */}
                    <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {FILTERS.map((f) => (
                                <button
                                    key={f.id}
                                    type="button"
                                    onClick={() => setLogFilter(f.id)}
                                    className={`rounded-full border px-3 py-1 text-xs font-bold transition cursor-pointer ${logFilter === f.id ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"}`}
                                >
                                    {f.label} <span className="opacity-70">{f.count}</span>
                                </button>
                            ))}
                        </div>
                        <div className="flex items-center gap-2">
                            <div className="relative flex-1 sm:w-52 sm:flex-none">
                                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                                <input value={logQuery} onChange={(e) => setLogQuery(e.target.value)} placeholder="Search caller or number" className="w-full rounded-xl border border-slate-200 bg-white py-2 pl-8 pr-3 text-xs focus:border-[var(--color-primary)] focus:outline-none" />
                            </div>
                            <button type="button" onClick={() => loadLogs(logLimit, true)} disabled={refreshing || logsLoading} title="Refresh" className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-500 hover:text-[var(--color-primary)] disabled:opacity-50 cursor-pointer">
                                <RefreshCcw size={14} className={refreshing ? "animate-spin" : ""} />
                            </button>
                        </div>
                    </div>

                    {/* list */}
                    {logsError ? (
                        <div className="rounded-2xl border border-red-200 bg-red-50 p-6 text-center">
                            <AlertCircle className="mx-auto mb-2 text-red-500" size={26} />
                            <p className="text-sm font-bold text-red-700">{logsError}</p>
                            <button type="button" onClick={() => loadLogs(logLimit)} className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer">
                                <RefreshCcw size={13} /> Try again
                            </button>
                        </div>
                    ) : logsLoading ? (
                        <div className="space-y-2.5">
                            {[1, 2, 3, 4].map((i) => <div key={i} className="h-[72px] animate-pulse rounded-2xl border border-slate-200 bg-white" />)}
                        </div>
                    ) : logs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center">
                            <span className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400">
                                <PhoneIncoming size={26} />
                            </span>
                            <h3 className="text-base font-extrabold text-slate-900">No callbacks yet</h3>
                            <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">When a customer you called rings back, it shows up here with who called and what happened.</p>
                        </div>
                    ) : visibleLogs.length === 0 ? (
                        <div className="rounded-2xl border border-slate-200 bg-white py-10 text-center">
                            <Search className="mx-auto mb-2 text-slate-300" size={26} />
                            <p className="text-sm font-bold text-slate-600">Nothing matches your filters</p>
                        </div>
                    ) : (
                        <>
                            <ul className="space-y-2.5">
                                {visibleLogs.map((l) => {
                                    const m = outcomeMeta(l)
                                    const tone = TONES[m.tone]
                                    return (
                                        <li key={l.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl border border-slate-200 bg-white p-4 transition hover:border-[var(--color-primary-light)]">
                                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${tone.icon}`}>
                                                <m.Icon size={17} />
                                            </span>

                                            <div className="min-w-0 flex-1 basis-56">
                                                <p className="truncate text-sm font-extrabold text-slate-900">
                                                    {l.callerName || "Unknown caller"}
                                                    <span className="ml-2 text-xs font-medium tabular-nums text-slate-500">{formatCaller(l.fromNumber)}</span>
                                                </p>
                                                <p className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-slate-500">
                                                    {l.forwardedToNumber ? (
                                                        <>
                                                            <ArrowRight size={12} className="shrink-0 text-slate-400" />
                                                            <span className="truncate">
                                                                {l.forwardedToName || "Forwarded"} · {prettyNumber(l.forwardedToNumber)}
                                                            </span>
                                                        </>
                                                    ) : (
                                                        <span>No active number at the time</span>
                                                    )}
                                                </p>
                                            </div>

                                            <div className="flex shrink-0 items-center gap-4">
                                                <div className="text-right">
                                                    <span className={`inline-block rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${tone.chip}`}>{m.label}</span>
                                                    {l.outcome === "ANSWERED" && <p className="mt-1 text-[11px] font-semibold text-slate-500">{formatDuration(l.durationSec)}</p>}
                                                </div>
                                                <p className="w-20 text-right text-[11px] font-medium text-slate-400" title={fullDate(l.createdAt)}>{timeAgo(l.createdAt)}</p>
                                            </div>
                                        </li>
                                    )
                                })}
                            </ul>

                            {logs.length >= logLimit && (
                                <button type="button" onClick={() => setLogLimit((v) => v + LOG_PAGE_SIZE)} className="w-full rounded-xl border border-dashed border-slate-200 py-2.5 text-xs font-bold text-slate-500 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] cursor-pointer">
                                    Load {LOG_PAGE_SIZE} more
                                </button>
                            )}
                        </>
                    )}
                    <p className="text-center text-[11px] text-slate-400">Updates automatically every 30 seconds while this tab is open</p>
                </div>
            )}

            {/* ============================ DIALOGS ============================ */}
            {form && (
                <NumberFormDialog
                    key={form.item?.id || "new"}
                    mode={form.mode}
                    item={form.item}
                    numbers={numbers}
                    activeItem={activeItem}
                    busy={busy}
                    onClose={() => setForm(null)}
                    onSubmit={handleFormSubmit}
                />
            )}

            <Modal
                open={!!deleteTarget}
                title="Delete this number?"
                subtitle="This cannot be undone"
                onClose={() => setDeleteTarget(null)}
                busy={busy}
                footer={
                    <>
                        <GhostBtn onClick={() => setDeleteTarget(null)} disabled={busy}>Cancel</GhostBtn>
                        <PrimaryBtn danger busy={busy} onClick={handleDelete}>Delete</PrimaryBtn>
                    </>
                }
            >
                {deleteTarget && (
                    <>
                        <div className="flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 p-3">
                            <Avatar name={deleteTarget.name} className="h-10 w-10 text-sm" />
                            <div className="min-w-0">
                                <p className="truncate text-sm font-extrabold text-slate-900">{deleteTarget.name}</p>
                                <p className="text-xs text-slate-500">{prettyNumber(deleteTarget.number)}</p>
                            </div>
                        </div>
                        {deleteTarget.isActive && (
                            <p className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] font-medium text-amber-800">
                                <AlertCircle size={13} className="mt-px shrink-0" />
                                <span>This is your active number. After deleting it, callbacks will not be answered until you activate another number.</span>
                            </p>
                        )}
                    </>
                )}
            </Modal>

            <Modal
                open={!!switchTarget}
                title={switchTarget?.turnOn ? "Switch forwarding?" : "Turn off forwarding?"}
                subtitle={switchTarget?.turnOn ? "Only one number can be active at a time" : "Callbacks will not be answered"}
                onClose={() => setSwitchTarget(null)}
                busy={busy}
                footer={
                    <>
                        <GhostBtn onClick={() => setSwitchTarget(null)} disabled={busy}>Cancel</GhostBtn>
                        <PrimaryBtn danger={!switchTarget?.turnOn} busy={busy} onClick={handleSwitch}>
                            {switchTarget?.turnOn ? (activeItem ? "Switch" : "Turn on") : "Turn off"}
                        </PrimaryBtn>
                    </>
                }
            >
                {switchTarget && (
                    <div className="flex items-center gap-2.5">
                        <NumberTile label="Now" item={activeItem} tone="muted" />
                        <ArrowRight size={16} className="shrink-0 text-slate-400" />
                        <NumberTile label="After" item={switchTarget.turnOn ? switchTarget.item : null} tone="active" />
                    </div>
                )}
            </Modal>
        </div>
    )
}