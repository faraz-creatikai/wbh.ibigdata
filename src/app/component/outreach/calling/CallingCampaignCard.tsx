"use client"

import { useEffect, useState } from "react"
import StatTiles from "./StatTiles"
import { btnPrimary, btnSecondary } from "../CampaignUi"
import type { CampaignListItem } from "@/store/masters/outreachcampaign/outreachcampaign.interface"
import { Run, getRuns } from "./callingStats"

export default function CallingCampaignCard({ campaign: c, onRun, onResults, onSchedules, onEdit, onDelete }: {
    campaign: CampaignListItem; onRun: () => void; onResults: () => void; onSchedules: () => void; onEdit: () => void; onDelete: () => void
}) {
    const [last, setLast] = useState<Run | null>(null)
    const [failed, setFailed] = useState(false)
    useEffect(() => {
        if (c._count.runs) getRuns(c.id, 1, 1).then((r) => setLast(r.data[0] ?? null)).catch(() => setFailed(true))
    }, [c.id, c._count.runs])

    const facts = [
        ["Customers", c.customerCount],
        ["Runs", c._count.runs],
        ["Schedules", c._count.schedules],
        ["Last run", c.lastRunAt ? new Date(c.lastRunAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "Never"],
    ] as const

    return (
        <article className="flex flex-col gap-4 rounded-xl border border-slate-200 p-4">
            <div className="flex items-center justify-between gap-3">
                <h2 className="truncate font-semibold text-slate-900">{c.name}</h2>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${c.status === "paused" ? "bg-amber-50 text-amber-700" : "bg-emerald-50 text-emerald-700"}`}>
                    {c.status === "paused" ? "Paused" : "Active"}
                </span>
            </div>
            <dl className="grid grid-cols-4 gap-2">
                {facts.map(([label, value]) => (
                    <div key={label} className="rounded-lg bg-slate-50 px-3 py-2">
                        <dt className="text-xs text-slate-500">{label}</dt>
                        <dd className="font-semibold text-slate-900">{value}</dd>
                    </div>
                ))}
            </dl>
            {last ? (
                <div className="space-y-2">
                    <p className="text-sm text-slate-600">Last run: <span className="capitalize">{last.status}</span></p>
                    <StatTiles stats={last.stats} />
                </div>
            ) : (
                <p className="text-sm text-slate-500">{failed ? "Couldn’t load the last run’s results." : c._count.runs ? "Loading results…" : "Not run yet."}</p>
            )}
            <div className="mt-auto flex flex-wrap justify-end gap-2">
                <button type="button" className={btnSecondary} onClick={onDelete}>Delete</button>
                <button type="button" className={btnSecondary} onClick={onResults}>Run history</button>
                <button type="button" className={btnSecondary} onClick={onSchedules}>Schedule</button>
                <button type="button" className={btnSecondary} onClick={onEdit}>Edit</button>
                <button type="button" className={btnPrimary} onClick={onRun}>Call now</button>
            </div>
        </article>
    )
}