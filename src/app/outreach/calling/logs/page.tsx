"use client"

import React, { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import {
    Search,
    History,
    PhoneOutgoing,
    PhoneMissed,
    Clock,
    CheckCircle2,
    AlertCircle,
    Loader2,
    RefreshCcw,
    FileText,
    X,
    Phone,
    Settings2,
    IndianRupee,
    Copy,
    User,
    Layers,
    Filter,
  PhoneForwarded,
  Timer,
} from "lucide-react"

import {
    getOutreachCalls,
    getOutreachCallById,
    getOutreachAgents,
} from "@/store/outreachcalling/outreachcalling"
import {
    OutreachCallLog,
    OutreachCallStatus,
    OutreachVoiceAgent,
  getEndKind,
} from "@/store/outreachcalling/outreachcalling.interface"

const STATUS_TABS: { id: "ALL" | OutreachCallStatus; label: string }[] = [
    { id: "ALL", label: "All Calls" },
    { id: "COMPLETED", label: "Completed" },
    { id: "IN_PROGRESS", label: "In Progress" },
    { id: "QUEUED", label: "Queued" },
    { id: "FAILED", label: "Failed" },
    { id: "NO_ANSWER", label: "No Answer" },
]

const formatTalkTime = (seconds: number) => {
    if (!seconds || seconds <= 0) return "0s"
    const h = Math.floor(seconds / 3600)
    const m = Math.floor((seconds % 3600) / 60)
    const s = Math.floor(seconds % 60)
    if (h > 0) return `${h}h ${m}m`
    if (m > 0) return `${m}m ${s}s`
    return `${s}s`
}

const EndBadge = ({ notes }: { notes?: string | null }) => {
    const kind = getEndKind(notes)
    if (kind === "transferred")
        return (
            <span className="mt-1 inline-flex items-center gap-1 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 ring-1 ring-emerald-200">
                <PhoneForwarded className="h-2.5 w-2.5" /> Transferred
            </span>
        )
    if (kind === "cut")
        return (
            <span className="mt-1 inline-flex items-center gap-1 rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 ring-1 ring-amber-200">
                <Timer className="h-2.5 w-2.5" /> Auto-cut
            </span>
        )
    return null
}

const formatCostInr = (cost: number | null | undefined) => {
    if (cost === null || cost === undefined) return "₹0.00"
    return `₹${Number(cost).toFixed(2)}`
}

export default function OutreachCallLogsPage() {
    const [calls, setCalls] = useState<OutreachCallLog[]>([])
    const [agents, setAgents] = useState<OutreachVoiceAgent[]>([])
    const [loading, setLoading] = useState(true)
    const [refreshing, setRefreshing] = useState(false)

    // Filters
    const [statusFilter, setStatusFilter] = useState<"ALL" | OutreachCallStatus>("ALL")
    const [agentFilter, setAgentFilter] = useState<string>("ALL")
    const [modeFilter, setModeFilter] = useState<string>("ALL")
    const [searchQuery, setSearchQuery] = useState("")
    const [limit, setLimit] = useState<number>(100)

    // Transcript / Details Modal
    const [selectedCall, setSelectedCall] = useState<OutreachCallLog | null>(null)
    const [loadingDetailId, setLoadingDetailId] = useState<string | null>(null)

    const loadData = async (isManualRefresh = false) => {
        if (isManualRefresh) setRefreshing(true)
        else setLoading(true)

        const [callsRes, agentsRes] = await Promise.all([
            getOutreachCalls({
                ...(statusFilter !== "ALL" && { status: statusFilter }),
                limit,
            }),
            getOutreachAgents(),
        ])

        if (!callsRes.success) {
            toast.error(callsRes.message || "Failed to load outreach call logs")
        } else {
            setCalls(callsRes.data || [])
        }

        if (agentsRes.success && agentsRes.data) {
            setAgents(agentsRes.data)
        }

        setLoading(false)
        setRefreshing(false)
    }

    useEffect(() => {
        loadData()
    }, [statusFilter, limit])

    const filteredCalls = useMemo(() => {
        return calls.filter((call) => {
            if (agentFilter !== "ALL" && call.agentId !== agentFilter) return false
            if (modeFilter !== "ALL" && call.mode !== modeFilter) return false

            const q = searchQuery.trim().toLowerCase()
            if (!q) return true

            return (
                (call.recipientName || "").toLowerCase().includes(q) ||
                call.recipientPhone.toLowerCase().includes(q) ||
                (call.agent?.name || "").toLowerCase().includes(q) ||
                (call.batchName || "").toLowerCase().includes(q) ||
                (call.initiatedByAdminName || "").toLowerCase().includes(q)
            )
        })
    }, [calls, agentFilter, modeFilter, searchQuery])

    // Summary Metrics
    const metrics = useMemo(() => {
        const completed = filteredCalls.filter((c) => c.status === "COMPLETED")
        const failed = filteredCalls.filter(
            (c) => c.status === "FAILED" || c.status === "NO_ANSWER"
        )
        const totalTalkSec = completed.reduce((sum, c) => sum + (c.durationSec || 0), 0)
        const totalCostInr = filteredCalls.reduce(
            (sum, c) => sum + Number(c.estimatedCostInr || 0),
            0
        )

        return {
            total: filteredCalls.length,
            completed: completed.length,
            failed: failed.length,
            totalTalkSec,
            totalCostInr,
        }
    }, [filteredCalls])

    const handleOpenDetails = async (call: OutreachCallLog) => {
        // Open immediately with cached row data, then hydrate latest transcript from GET /calls/:id
        setSelectedCall(call)
        setLoadingDetailId(call.id)
        const res = await getOutreachCallById(call.id)
        setLoadingDetailId(null)
        if (res.success && res.data) {
            setSelectedCall(res.data)
        }
    }

    const handleCopyTranscript = (call: OutreachCallLog) => {
        const turns = Array.isArray(call.transcript) ? call.transcript : []
        if (!turns.length) {
            toast.error("No transcript available to copy")
            return
        }
        const formatted = turns
            .map((t) => `${t.role === "assistant" ? "AI Agent" : "Recipient"}: ${t.text}`)
            .join("\n")

        navigator.clipboard
            .writeText(formatted)
            .then(() => toast.success("Transcript copied to clipboard"))
            .catch(() => toast.error("Failed to copy transcript"))
    }

    const getStatusBadge = (status: OutreachCallStatus) => {
        switch (status) {
            case "COMPLETED":
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                        <CheckCircle2 className="h-3 w-3" />
                        Completed
                    </span>
                )
            case "IN_PROGRESS":
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-semibold text-[var(--color-primary)] ring-1 ring-[var(--color-primary-light)]">
                        <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-primary)] animate-ping" />
                        In Progress
                    </span>
                )
            case "QUEUED":
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-700 ring-1 ring-amber-200">
                        <Clock className="h-3 w-3" />
                        Queued
                    </span>
                )
            case "NO_ANSWER":
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600 ring-1 ring-slate-200">
                        <PhoneMissed className="h-3 w-3" />
                        No Answer
                    </span>
                )
            default:
                return (
                    <span className="inline-flex items-center gap-1 rounded-full bg-red-50 px-2.5 py-0.5 text-xs font-semibold text-red-600 ring-1 ring-red-200">
                        <AlertCircle className="h-3 w-3" />
                        Failed
                    </span>
                )
        }
    }

    return (
        <div className="min-h-screen w-full bg-white rounded-2xl overflow-hidden text-slate-900">
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

            {/* Top Header Bar */}
            <div className="w-full border-b border-slate-200 bg-white px-6 py-5">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                            <img
                                src="/taskbot.png"
                                alt="Outreach Call Logs"
                                className="h-full w-full object-contain"
                            />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                                    Outreach Call Logs
                                </h1>
                                <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                                    {filteredCalls.length} Sessions
                                </span>
                            </div>
                            <p className="mt-0.5 text-sm text-slate-500">
                                Audit AI voice calls, talk durations, transcripts, and estimated INR usage
                            </p>
                        </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2.5">
                        <button
                            type="button"
                            disabled={refreshing}
                            onClick={() => loadData(true)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50 cursor-pointer"
                        >
                            <RefreshCcw className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`} />
                            Refresh
                        </button>
                        <Link
                            href="/outreach/calling/agents"
                            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]"
                        >
                            <Settings2 className="h-4 w-4" />
                            Agents
                        </Link>
                        <Link
                            href="/outreach/calling"
                            className="inline-flex items-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-[var(--color-primary-dark)]"
                        >
                            <Phone className="h-4 w-4" />
                            Open Dialer
                        </Link>
                    </div>
                </div>
            </div>

            {/* Main Content */}
            <div className="w-full px-6 py-6 space-y-5">
                {/* KPI Summary Cards */}
                <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                        <p className="text-xs font-medium text-slate-500">Total Calls</p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">{metrics.total}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                        <p className="text-xs font-medium text-slate-500">Completed</p>
                        <p className="mt-1 text-2xl font-bold text-emerald-600">{metrics.completed}</p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                        <p className="text-xs font-medium text-slate-500">Total Talk Time</p>
                        <p className="mt-1 text-2xl font-bold text-[var(--color-primary)]">
                            {formatTalkTime(metrics.totalTalkSec)}
                        </p>
                    </div>
                    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-2xs">
                        <p className="text-xs font-medium text-slate-500">Estimated Cost</p>
                        <p className="mt-1 text-2xl font-bold text-slate-900">
                            {formatCostInr(metrics.totalCostInr)}
                        </p>
                    </div>
                </div>

                {/* Filter Toolbar */}
                <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                        {/* Search */}
                        <div className="relative min-w-[260px] flex-1 max-w-md">
                            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Search recipient, phone, agent, batch, or admin..."
                                className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder-slate-400 transition focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                            />
                        </div>

                        {/* Agent, Mode & Limit Dropdowns */}
                        <div className="flex flex-wrap items-center gap-2">
                            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                                <Filter className="h-3.5 w-3.5" />
                            </div>

                            <select
                                value={agentFilter}
                                onChange={(e) => setAgentFilter(e.target.value)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                            >
                                <option value="ALL">All Voice Agents</option>
                                {agents.map((a) => (
                                    <option key={a.id} value={a.id}>
                                        {a.name}
                                    </option>
                                ))}
                            </select>

                            <select
                                value={modeFilter}
                                onChange={(e) => setModeFilter(e.target.value)}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                            >
                                <option value="ALL">All Modes</option>
                                <option value="AI">AI Call</option>
                                <option value="WEB_TEST">Web Test</option>
                                <option value="MANUAL">Manual</option>
                            </select>

                            <select
                                value={limit}
                                onChange={(e) => setLimit(Number(e.target.value))}
                                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-700 focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
                            >
                                <option value={50}>Last 50</option>
                                <option value={100}>Last 100</option>
                                <option value={200}>Last 200</option>
                            </select>
                        </div>
                    </div>

                    {/* Status Filter Pills */}
                    <div className="flex flex-wrap items-center gap-1.5 border-t border-slate-100 pt-2.5">
                        {STATUS_TABS.map((tab) => {
                            const active = statusFilter === tab.id
                            return (
                                <button
                                    key={tab.id}
                                    type="button"
                                    onClick={() => setStatusFilter(tab.id)}
                                    className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${active
                                            ? "bg-[var(--color-primary)] text-white shadow-2xs"
                                            : "bg-slate-50 text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                                        }`}
                                >
                                    {tab.label}
                                </button>
                            )
                        })}
                    </div>
                </div>

                {/* Full-Width Desktop Data Table */}
                <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
                    {loading ? (
                        <div className="flex flex-col items-center justify-center py-20 text-slate-500">
                            <Loader2 className="h-7 w-7 animate-spin text-[var(--color-primary)]" />
                            <p className="mt-2.5 text-sm">Loading outreach call logs...</p>
                        </div>
                    ) : filteredCalls.length === 0 ? (
                        <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
                            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-2.5">
                                <History className="h-6 w-6 text-[var(--color-primary)]" />
                            </div>
                            <h3 className="text-base font-semibold text-slate-900">No call logs found</h3>
                            <p className="mt-1 max-w-md text-sm text-slate-500">
                                {calls.length === 0
                                    ? "No outreach calls have been initiated yet. Open the dialer to make your first call."
                                    : "No calls match your current search or filter selection."}
                            </p>
                        </div>
                    ) : (
                        <table className="w-full table-fixed border-collapse text-left">
                            <thead>
                                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                                    <th className="w-[22%] px-5 py-3.5">Recipient</th>
                                    <th className="w-[18%] px-4 py-3.5">AI Agent & Mode</th>
                                    <th className="w-[14%] px-4 py-3.5">Initiated By</th>
                                    <th className="w-[13%] px-4 py-3.5">Status</th>
                                    <th className="w-[11%] px-4 py-3.5">Duration / Cost</th>
                                    <th className="w-[12%] px-4 py-3.5">Date</th>
                                    <th className="w-[10%] px-5 py-3.5 text-right">Transcript</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {filteredCalls.map((call) => {
                                    const turnCount = Array.isArray(call.transcript) ? call.transcript.length : 0
                                    return (
                                        <tr
                                            key={call.id}
                                            onClick={() => handleOpenDetails(call)}
                                            className="transition hover:bg-[var(--color-primary-lighter)]/35 cursor-pointer"
                                        >
                                            {/* Recipient */}
                                            <td className="px-5 py-3.5 align-top">
                                                <div className="flex items-start gap-2.5">
                                                    <span
                                                        className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${call.status === "COMPLETED"
                                                                ? "bg-emerald-50 text-emerald-600"
                                                                : "bg-slate-100 text-slate-500"
                                                            }`}
                                                    >
                                                        <PhoneOutgoing className="h-3.5 w-3.5" />
                                                    </span>
                                                    <div className="min-w-0">
                                                        <p className="truncate font-semibold text-slate-900">
                                                            {call.recipientName || "Unknown Recipient"}
                                                        </p>
                                                        <p className="font-mono text-xs text-slate-500">
                                                            {call.recipientPhone}
                                                        </p>
                                                        {call.batchName && (
                                                            <span className="mt-1 inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600 truncate max-w-full">
                                                                <Layers className="h-2.5 w-2.5" />
                                                                {call.batchName}
                                                            </span>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Agent & Mode */}
                                            <td className="px-4 py-3.5 align-top">
                                                <div className="flex items-center gap-2">
                                                    <img
                                                        src="/taskbot.png"
                                                        alt="Agent"
                                                        className="h-5 w-5 shrink-0 rounded object-contain"
                                                    />
                                                    <span className="truncate text-xs font-semibold text-slate-800">
                                                        {call.agent?.name || "Default Agent"}
                                                    </span>
                                                </div>
                                                <span className="mt-1 inline-block rounded border border-slate-200 bg-slate-50 px-1.5 py-0.5 font-mono text-[10px] font-medium text-slate-600">
                                                    {call.mode}
                                                </span>
                                            </td>

                                            {/* Initiated By */}
                                            <td className="px-4 py-3.5 align-top text-xs text-slate-600">
                                                <div className="flex items-center gap-1.5 truncate font-medium text-slate-700">
                                                    <User className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                                                    <span className="truncate">
                                                        {call.initiatedByAdminName || "Admin"}
                                                    </span>
                                                </div>
                                                {call.externalCustomerId && (
                                                    <span className="mt-1 inline-block rounded bg-[var(--color-primary-lighter)] px-1.5 py-0.5 text-[10px] font-medium text-[var(--color-primary)]">
                                                        CRM Lead Linked
                                                    </span>
                                                )}
                                            </td>

                                            {/* Status */}
                                            <td className="px-4 py-3.5 align-top">
                                                {getStatusBadge(call.status)}
                                            </td>

                                            {/* Duration / Cost */}
                                            <td className="px-4 py-3.5 align-top">
                                                <p className="font-mono text-xs font-semibold text-slate-800">
                                                    {call.durationSec ? `${call.durationSec}s` : "—"}
                                                </p>
                                                <EndBadge notes={call.notes} />
                                                <p className="mt-0.5 flex items-center gap-0.5 font-mono text-[11px] text-slate-500">
                                                    <IndianRupee className="h-2.5 w-2.5" />
                                                    {Number(call.estimatedCostInr || 0).toFixed(3)}
                                                </p>
                                            </td>

                                            {/* Date */}
                                            <td className="px-4 py-3.5 align-top text-xs text-slate-500">
                                                <p className="font-medium text-slate-700">
                                                    {new Date(call.createdAt).toLocaleDateString("en-IN", {
                                                        day: "2-digit",
                                                        month: "short",
                                                        year: "numeric",
                                                    })}
                                                </p>
                                                <p className="mt-0.5 text-[11px] text-slate-400">
                                                    {new Date(call.createdAt).toLocaleTimeString("en-IN", {
                                                        hour: "2-digit",
                                                        minute: "2-digit",
                                                    })}
                                                </p>
                                            </td>

                                            {/* Transcript Button */}
                                            <td
                                                className="px-5 py-3.5 align-top text-right"
                                                onClick={(e) => e.stopPropagation()}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => handleOpenDetails(call)}
                                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] cursor-pointer"
                                                >
                                                    <FileText className="h-3.5 w-3.5" />
                                                    {turnCount > 0 ? `${turnCount} turns` : "View"}
                                                </button>
                                            </td>
                                        </tr>
                                    )
                                })}
                            </tbody>
                        </table>
                    )}
                </div>
            </div>

            {/* ===================================================================== */}
            {/* CALL TRANSCRIPT & METADATA DIALOG                                     */}
            {/* ===================================================================== */}
            {selectedCall && (
                <div
                    className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
                    onClick={() => setSelectedCall(null)}
                >
                    <div
                        className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Header */}
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                            <div className="flex items-center gap-3 min-w-0">
                                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                                    <img
                                        src="/taskbot.png"
                                        alt="Agent"
                                        className="h-full w-full object-contain"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <div className="flex items-center gap-2">
                                        <h3 className="truncate text-base font-semibold text-slate-900">
                                            {selectedCall.recipientName || selectedCall.recipientPhone}
                                        </h3>
                                        {getStatusBadge(selectedCall.status)}
                                    </div>
                                    <p className="mt-0.5 text-xs text-slate-500">
                                        {selectedCall.recipientPhone} · Agent:{" "}
                                        <span className="font-semibold text-slate-700">
                                            {selectedCall.agent?.name || "Default"}
                                        </span>{" "}
                                        · {selectedCall.durationSec ? `${selectedCall.durationSec}s` : "0s"} ·{" "}
                                        {formatCostInr(selectedCall.estimatedCostInr)}
                                    </p>
                                </div>
                            </div>

                            <div className="flex items-center gap-1.5">
                                <button
                                    type="button"
                                    onClick={() => handleCopyTranscript(selectedCall)}
                                    title="Copy transcript"
                                    className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] cursor-pointer"
                                >
                                    <Copy className="h-3.5 w-3.5" />
                                    Copy
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setSelectedCall(null)}
                                    className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
                                >
                                    <X className="h-5 w-5" />
                                </button>
                            </div>
                        </div>

                        {/* Metadata Strip */}
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 border-b border-slate-200 bg-white px-6 py-3 text-xs">
                            <div>
                                <span className="text-slate-400 block">Initiated By</span>
                                <span className="font-semibold text-slate-800">
                                    {selectedCall.initiatedByAdminName || "Admin"}
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-400 block">Call Mode</span>
                                <span className="font-mono font-semibold text-slate-800">
                                    {selectedCall.mode}
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-400 block">Batch / Campaign</span>
                                <span className="font-semibold text-slate-800">
                                    {selectedCall.batchName || "Single Call"}
                                </span>
                            </div>
                            <div>
                                <span className="text-slate-400 block">Started At</span>
                                <span className="font-semibold text-slate-800">
                                    {new Date(selectedCall.createdAt).toLocaleString("en-IN", {
                                        day: "2-digit",
                                        month: "short",
                                        hour: "2-digit",
                                        minute: "2-digit",
                                    })}
                                </span>
                            </div>
                        </div>

                        {selectedCall.notes && (
                            <div className="flex items-start gap-2 border-b border-slate-200 bg-white px-6 py-2.5 text-xs">
                                <span className="shrink-0 font-semibold text-slate-500">How it ended:</span>
                                <span className="font-medium text-slate-800">{selectedCall.notes}</span>
                            </div>
                        )}

                        {(selectedCall.summary || selectedCall.recordingUrl) && (
                            <div className="border-b border-slate-200 bg-slate-50/70 px-6 py-3.5 space-y-2.5">
                                {selectedCall.summary && (
                                    <p className="text-xs text-slate-700">
                                        <span className="font-semibold text-slate-900">Summary: </span>
                                        {selectedCall.summary}
                                    </p>
                                )}
                                {selectedCall.recordingUrl && (
                                    <div>
                                        <span className="mb-1 block text-[11px] font-semibold text-slate-500">
                                            Call Recording
                                        </span>
                                        <audio
                                            controls
                                            src={selectedCall.recordingUrl}
                                            className="h-9 w-full"
                                        />
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Transcript Body */}
                        <div className="max-h-[60vh] overflow-y-auto bg-slate-50/40 p-6 space-y-3">
                            {loadingDetailId === selectedCall.id ? (
                                <div className="flex items-center justify-center py-10 text-xs text-slate-500 gap-2">
                                    <Loader2 className="h-4 w-4 animate-spin text-[var(--color-primary)]" />
                                    Loading full transcript...
                                </div>
                            ) : !selectedCall.transcript || selectedCall.transcript.length === 0 ? (
                                <div className="py-12 text-center">
                                    <History className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                                    <p className="text-sm font-semibold text-slate-700">
                                        No transcript recorded
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        Calls that ended before conversation started do not contain transcript turns.
                                    </p>
                                </div>
                            ) : (
                                selectedCall.transcript.map((turn, idx) => {
                                    const isAssistant = turn.role === "assistant"
                                    return (
                                        <div
                                            key={idx}
                                            className={`flex items-start gap-2.5 ${isAssistant ? "justify-start" : "justify-end"
                                                }`}
                                        >
                                            {isAssistant && (
                                                <img
                                                    src="/taskbot.png"
                                                    alt="AI"
                                                    className="mt-0.5 h-7 w-7 shrink-0 rounded-full border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1 object-contain"
                                                />
                                            )}
                                            <div
                                                className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${isAssistant
                                                        ? "rounded-tl-sm border border-slate-200 bg-white text-slate-800"
                                                        : "rounded-tr-sm bg-[var(--color-primary)] text-white"
                                                    }`}
                                            >
                                                <div className="flex items-center justify-between gap-4 mb-0.5">
                                                    <span
                                                        className={`text-[10px] font-bold uppercase ${isAssistant
                                                                ? "text-[var(--color-primary)]"
                                                                : "text-[var(--color-primary-light)]"
                                                            }`}
                                                    >
                                                        {isAssistant ? "AI Agent" : "Recipient"}
                                                    </span>
                                                    {turn.ts && (
                                                        <span
                                                            className={`text-[10px] ${isAssistant
                                                                    ? "text-slate-400"
                                                                    : "text-[var(--color-primary-light)]"
                                                                }`}
                                                        >
                                                            {new Date(turn.ts).toLocaleTimeString("en-IN", {
                                                                hour: "2-digit",
                                                                minute: "2-digit",
                                                                second: "2-digit",
                                                            })}
                                                        </span>
                                                    )}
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