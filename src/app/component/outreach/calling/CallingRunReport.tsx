"use client"

import { useEffect, useState } from "react"
import PanelShell from "../PanelShell"
import StatTiles from "./StatTiles"
import { Banner, Pagination, Spinner, btnSecondary, cx } from "../CampaignUi"
import { cancelCampaignRun } from "@/store/masters/outreachcampaign/outreachcampaign"
import { getOutreachCallById } from "@/store/outreachcalling/outreachcalling"
import type { OutreachTranscriptTurn } from "@/store/outreachcalling/outreachcalling.interface"
import { LABELS, Outcome, Row, Run, getRun, getRuns, inr, time, tone } from "./callingStats"

const when = (iso: string) => new Date(iso).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
const about = (r: Run) => `${r.trigger === "manual" ? "Manual" : "Scheduled"} run, ${r.totalCustomers} customers, ${r.status}`

function CallRow({ row }: { row: Row }) {
    const [open, setOpen] = useState(false)
    const [turns, setTurns] = useState<OutreachTranscriptTurn[] | null>(null)
    const toggle = () => {
        setOpen(!open)
        if (!turns && row.callId) getOutreachCallById(row.callId).then((r) => setTurns(r.data?.transcript ?? []))
    }
    return (
        <li className="px-4 py-3 text-sm">
            <button type="button" onClick={toggle} aria-expanded={open} className="flex w-full cursor-pointer items-center justify-between gap-3 text-left">
                <span className="min-w-0">
                    <span className="block truncate font-medium text-slate-900">{row.name}</span>
                    <span className="text-xs text-slate-500">{row.phone || "No number"}</span>
                </span>
                <span className="flex items-center gap-3 text-xs text-slate-600">
                    {row.callId && <span>{time(row.durationSec)}, {inr(row.costInr)}</span>}
                    <span className={cx("rounded-full px-2.5 py-1 font-medium", tone(row.outcome))}>{LABELS[row.outcome]}</span>
                </span>
            </button>
            {open && (
                <div className="mt-3 space-y-2 rounded-lg bg-slate-50 p-3">
                    <p className="text-slate-600">{row.notes || row.detail || "No extra details"}</p>
                    {row.recordingUrl && <audio controls src={row.recordingUrl} className="w-full" />}
                    {row.callId && !turns && <Spinner />}
                    {turns?.map((t, i) => (
                        <p key={i}><span className="font-medium">{t.role === "user" ? "Customer" : "Agent"}: </span>{t.text}</p>
                    ))}
                </div>
            )}
        </li>
    )
}

export default function CallingRunReport({ campaign, initialRunId, onClose }: {
    campaign: { id: string; name: string }; initialRunId?: string; onClose: () => void
}) {
    const [runId, setRunId] = useState(initialRunId ?? "")
    const [history, setHistory] = useState<{ total: number; data: Run[] } | null>(null)
    const [run, setRun] = useState<(Run & { rows: Row[] }) | null>(null)
    const [page, setPage] = useState(1)
    const [filter, setFilter] = useState<Outcome | "">("")
    const [error, setError] = useState<string | null>(null)
    const [tick, setTick] = useState(0)

    useEffect(() => {
        let alive = true
        let timer: ReturnType<typeof setTimeout>
        const load = async () => {
            try {
                if (runId) {
                    const r = await getRun(campaign.id, runId)
                    if (!alive) return
                    setRun(r.data)
                    if (r.data.status === "running") timer = setTimeout(load, 8000)
                } else {
                    const r = await getRuns(campaign.id, page)
                    if (alive) setHistory(r)
                }
                setError(null)
            } catch (e: any) {
                if (alive) setError(e.message)
            }
        }
        load()
        return () => { alive = false; clearTimeout(timer) }
    }, [campaign.id, runId, page, tick])

    const stop = async () => {
        const r = await cancelCampaignRun(campaign.id, runId)
        if (!r.ok) return setError(r.error.message)
        setTick((t) => t + 1)
    }
    const shown = run?.id === runId ? run : null
    const rows = shown?.rows.filter((r) => !filter || r.outcome === filter) ?? []

    return (
        <PanelShell title={runId ? "Call report" : "Run history"} subtitle={campaign.name} onClose={onClose}>
            <div className="space-y-4">
                {error && <Banner tone="error">{error}</Banner>}
                {!runId && (
                    <>
                        {!history && !error && <Spinner />}
                        {history && !history.total && <p className="text-sm text-slate-600">This campaign hasn’t run yet.</p>}
                        {history?.data.map((r) => (
                            <button key={r.id} type="button" onClick={() => { setRunId(r.id); setFilter("") }} className="block w-full cursor-pointer space-y-3 rounded-xl border border-slate-200 p-4 text-left hover:bg-slate-50">
                                <p className="font-medium text-slate-900">{when(r.startedAt)}</p>
                                <p className="text-sm text-slate-500">{about(r)}</p>
                                <StatTiles stats={r.stats} />
                            </button>
                        ))}
                        {history && history.total > 5 && <Pagination page={page} limit={5} total={history.total} itemCount={history.data.length} onPage={setPage} />}
                    </>
                )}
                {runId && (
                    <>
                        <div className="flex justify-between gap-2">
                            <button type="button" className={btnSecondary} onClick={() => setRunId("")}>All runs</button>
                            {shown?.status === "running" && <button type="button" className={btnSecondary} onClick={stop}>Stop calling</button>}
                        </div>
                        {!shown && !error && <Spinner />}
                        {shown && (
                            <>
                                <p className="text-sm text-slate-600">{when(shown.startedAt)}. {about(shown)}.</p>
                                {shown.error && <Banner tone="error">{shown.error}</Banner>}
                                <StatTiles stats={shown.stats} />
                                <div className="flex flex-wrap gap-2">
                                    {(["", "answered", "no_answer", "voicemail", "failed", "skipped"] as const).map((o) => (
                                        <button key={o} type="button" onClick={() => setFilter(o)} className={cx("cursor-pointer rounded-full border px-3 py-1 text-xs font-medium", filter === o ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 text-slate-600")}>
                                            {o ? LABELS[o] : "All"}
                                        </button>
                                    ))}
                                </div>
                                {rows.length ? (
                                    <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">{rows.map((r) => <CallRow key={r.id} row={r} />)}</ul>
                                ) : <p className="text-sm text-slate-600">No calls to show here.</p>}
                            </>
                        )}
                    </>
                )}
            </div>
        </PanelShell>
    )
}