"use client"

import React from "react"
import toast from "react-hot-toast"
import { AlertCircle, CheckCircle2, Clock, Copy, History, PhoneMissed, X } from "lucide-react"

const inr = (n: any) => `₹${Number(n || 0).toFixed(3)}`
const when = (d: string) =>
    new Date(d).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })

// Extra row under each call card: status, cost and recording
export const CallLogExtras = ({ log }: { log: any }) => (
    <div className="flex basis-full flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5 text-[11px] font-semibold text-slate-600">
        <span className="rounded bg-slate-100 px-2 py-0.5">{String(log.status || "").replace(/_/g, " ")}</span>
        <span className="rounded bg-slate-100 px-2 py-0.5">{log.mode}</span>
        <span className="rounded bg-slate-100 px-2 py-0.5">Cost {inr(log.estimatedCostInr)}</span>
        {log.recordingUrl ? (
            <audio controls preload="none" onClick={(e) => e.stopPropagation()} src={log.recordingUrl} className="h-8 min-w-[220px] flex-1" />
        ) : (
            <span className="font-medium text-slate-400">No recording</span>
        )}
    </div>
)

const TOOLS = [
    { key: "llm", label: "AI model (LLM)", color: "#6366f1" },
    { key: "tts", label: "Voice (TTS)", color: "#10b981" },
    { key: "stt", label: "Speech-to-text (STT)", color: "#f59e0b" },
    { key: "telephony", label: "Telephony (Plivo)", color: "#0ea5e9" },
    { key: "other", label: "Older calls (not itemised)", color: "#9ca3af" },
]

const money = (n: any) => {
    const v = Number(n || 0)
    return `₹${v.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: v < 10 ? 3 : 2 })}`
}

const StatusBadge = ({ status }: { status: string }) => {
    const [label, tone, Icon]: [string, string, any] =
        status === "COMPLETED" ? ["Completed", "bg-emerald-50 text-emerald-700 ring-emerald-200", CheckCircle2]
            : status === "IN_PROGRESS" ? ["In Progress", "bg-[var(--color-primary-lighter)] text-[var(--color-primary)] ring-[var(--color-primary-light)]", Clock]
                : status === "QUEUED" ? ["Queued", "bg-amber-50 text-amber-700 ring-amber-200", Clock]
                    : status === "NO_ANSWER" ? ["No Answer", "bg-slate-100 text-slate-600 ring-slate-200", PhoneMissed]
                        : ["Failed", "bg-red-50 text-red-600 ring-red-200", AlertCircle]
    return (
        <span className={`inline-flex shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ${tone}`}>
            <Icon className="h-3 w-3" />{label}
        </span>
    )
}

// Same popup as the call logs page
export const CallDetailsModal = ({ call, onClose }: { call: any; onClose: () => void }) => {
    const turns: any[] = Array.isArray(call.transcript) ? call.transcript : []

    const b = call.costBreakdown || {}
    const cost: Record<string, number> = {
        llm: Number(b.llm) || 0,
        tts: Number(b.tts) || 0,
        stt: Number(b.stt) || 0,
        telephony: Number(call.telephonyCostInr) || 0,
    }
    cost.other = Math.max(0, Number(call.estimatedCostInr || 0) - (cost.llm + cost.tts + cost.stt + cost.telephony))

    const copy = () => {
        if (!turns.length) return toast.error("No transcript available to copy")
        navigator.clipboard
            .writeText(turns.map((t) => `${t.role === "assistant" ? "AI Agent" : "Recipient"}: ${t.text}`).join("\n"))
            .then(() => toast.success("Transcript copied to clipboard"))
            .catch(() => toast.error("Failed to copy transcript"))
    }

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]" onClick={onClose}>
            <div role="dialog" aria-label="Call details" className="max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
                <div className="flex items-center justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                    <div className="flex min-w-0 items-center gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                            <img src="/taskbot.png" alt="Agent" className="h-full w-full object-contain" />
                        </div>
                        <div className="min-w-0">
                            <div className="flex items-center gap-2">
                                <h3 className="truncate text-base font-semibold text-slate-900">{call.recipientName || call.recipientPhone}</h3>
                                <StatusBadge status={call.status} />
                            </div>
                            <p className="mt-0.5 text-xs text-slate-500">
                                {call.recipientPhone} · Agent: <span className="font-semibold text-slate-700">{call.agent?.name || "Default"}</span> · {call.durationSec || 0}s · {money(call.estimatedCostInr)}
                            </p>
                        </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                        <button type="button" onClick={copy} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)]">
                            <Copy className="h-3.5 w-3.5" />Copy
                        </button>
                        <button type="button" onClick={onClose} aria-label="Close" className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-200/70 hover:text-slate-700">
                            <X className="h-5 w-5" />
                        </button>
                    </div>
                </div>

                <div className="grid grid-cols-2 gap-3 border-b border-slate-200 bg-white px-6 py-3 text-xs sm:grid-cols-4">
                    <div><span className="block text-slate-400">Initiated By</span><span className="font-semibold text-slate-800">{call.initiatedByAdminName || "Admin"}</span></div>
                    <div><span className="block text-slate-400">Call Mode</span><span className="font-mono font-semibold text-slate-800">{call.mode}</span></div>
                    <div><span className="block text-slate-400">Batch / Campaign</span><span className="font-semibold text-slate-800">{call.batchName || "Single Call"}</span></div>
                    <div><span className="block text-slate-400">Started At</span><span className="font-semibold text-slate-800">{new Date(call.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></div>
                </div>

                <div className="border-b border-slate-200 bg-white px-6 py-3">
                    <p className="mb-2 text-[11px] font-semibold text-slate-500">Cost of this call</p>
                    <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-5">
                        {TOOLS.filter((x) => x.key !== "other" || cost.other > 0).map((x) => (
                            <div key={x.key} className="rounded-lg border border-slate-100 bg-slate-50 px-2.5 py-2">
                                <span className="flex items-center gap-1 text-[10px] text-slate-500"><span className="h-2 w-2 rounded-sm" style={{ background: x.color }} />{x.label}</span>
                                <span className="mt-0.5 block font-mono font-bold text-slate-800">
                                    {x.key === "telephony" && call.telephonyCostInr == null ? "—" : money(cost[x.key])}
                                </span>
                            </div>
                        ))}
                        <div className="rounded-lg border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] px-2.5 py-2">
                            <span className="text-[10px] text-slate-500">Total</span>
                            <span className="mt-0.5 block font-mono font-bold text-slate-900">{money(call.estimatedCostInr)}</span>
                        </div>
                    </div>
                </div>

                {call.notes && (
                    <div className="flex items-start gap-2 border-b border-slate-200 bg-white px-6 py-2.5 text-xs">
                        <span className="shrink-0 font-semibold text-slate-500">How it ended:</span>
                        <span className="font-medium text-slate-800">{call.notes}</span>
                    </div>
                )}

                {(call.summary || call.recordingUrl) && (
                    <div className="space-y-2.5 border-b border-slate-200 bg-slate-50/70 px-6 py-3.5">
                        {call.summary && <p className="text-xs text-slate-700"><span className="font-semibold text-slate-900">Summary: </span>{call.summary}</p>}
                        {call.recordingUrl && (
                            <div>
                                <span className="mb-1 block text-[11px] font-semibold text-slate-500">Call Recording</span>
                                <audio controls src={call.recordingUrl} className="h-9 w-full" />
                            </div>
                        )}
                    </div>
                )}

                <div className="max-h-[50vh] space-y-3 overflow-y-auto bg-slate-50/40 p-6">
                    {turns.length === 0 ? (
                        <div className="py-12 text-center">
                            <History className="mx-auto mb-2 h-7 w-7 text-slate-300" />
                            <p className="text-sm font-semibold text-slate-700">No transcript recorded</p>
                            <p className="mt-1 text-xs text-slate-500">Calls that ended before conversation started do not contain transcript turns.</p>
                        </div>
                    ) : (
                        turns.map((turn, i) => {
                            const ai = turn.role === "assistant"
                            return (
                                <div key={i} className={`flex items-start gap-2.5 ${ai ? "justify-start" : "justify-end"}`}>
                                    {ai && <img src="/taskbot.png" alt="AI" className="mt-0.5 h-7 w-7 shrink-0 rounded-full border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] object-contain p-1" />}
                                    <div className={`max-w-[78%] rounded-2xl px-4 py-2.5 text-sm shadow-2xs ${ai ? "rounded-tl-sm border border-slate-200 bg-white text-slate-800" : "rounded-tr-sm bg-[var(--color-primary)] text-white"}`}>
                                        <div className="mb-0.5 flex items-center justify-between gap-4">
                                            <span className={`text-[10px] font-bold uppercase ${ai ? "text-[var(--color-primary)]" : "text-[var(--color-primary-light)]"}`}>{ai ? "AI Agent" : "Recipient"}</span>
                                            {turn.ts && <span className={`text-[10px] ${ai ? "text-slate-400" : "text-[var(--color-primary-light)]"}`}>{new Date(turn.ts).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", second: "2-digit" })}</span>}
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
    )
}