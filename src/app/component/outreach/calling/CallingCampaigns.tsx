"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import CallingCampaignDialog from "./CallingCampaignDialog"
import CallingRunReport from "./CallingRunReport"
import CallingCampaignCard from "./CallingCampaignCard"
import CampaignSchedulesPanel from "../CampaignSchedulesPanel"
import ConfirmModal from "../ConfirmModel"
import { Banner, Pagination, Spinner, btnPrimary, btnSecondary, cx, inputCls, useDebounce } from "../CampaignUi"
import { deleteCampaign, getCampaigns, runCampaign } from "@/store/masters/outreachcampaign/outreachcampaign"
import type { CampaignListItem, Paginated } from "@/store/masters/outreachcampaign/outreachcampaign.interface"

const LIMIT = 10
type Target = { campaign: CampaignListItem; runId?: string }

export default function CallingCampaigns() {
    const [search, setSearch] = useState("")
    const q = useDebounce(search, 400)
    const [page, setPage] = useState(1)
    const [data, setData] = useState<Paginated<CampaignListItem> | null>(null)
    const [error, setError] = useState<string | null>(null)
    const [notice, setNotice] = useState<string | null>(null)
    const [tick, setTick] = useState(0)
    const [editing, setEditing] = useState<{ id: string | null } | null>(null)
    const [report, setReport] = useState<Target | null>(null)
    const [schedules, setSchedules] = useState<CampaignListItem | null>(null)
    const [confirm, setConfirm] = useState<{ kind: "run" | "delete"; campaign: CampaignListItem } | null>(null)
    const [busy, setBusy] = useState(false)
    const [confirmError, setConfirmError] = useState<string | null>(null)
    const reload = () => setTick((t) => t + 1)

    useEffect(() => {
        let alive = true
        getCampaigns({ page, limit: LIMIT, search: q, channel: "ai_calling" }).then((r) => {
            if (!alive) return
            if (r.ok) { setData(r.data); setError(null) } else setError(r.error.message)
        })
        return () => { alive = false }
    }, [page, q, tick])

    // calling-only campaigns: mixed ones belong to the email / WhatsApp screens
    const items = data?.data.filter((c) => c.channels.length === 1 && c.channels[0] === "ai_calling") ?? []

    const ask = (kind: "run" | "delete", campaign: CampaignListItem) => { setConfirmError(null); setConfirm({ kind, campaign }) }

    const onConfirm = async () => {
        if (!confirm) return
        const { kind, campaign } = confirm
        setBusy(true)
        if (kind === "run") {
            const r = await runCampaign(campaign.id)
            setBusy(false)
            if (!r.ok) return setConfirmError(r.error.message)
            setReport({ campaign, runId: r.data.run.id })
        } else {
            const r = await deleteCampaign(campaign.id)
            setBusy(false)
            if (!r.ok) return setConfirmError(r.error.message)
            setNotice(`Deleted “${campaign.name}”.`)
        }
        setConfirm(null)
        reload()
    }

    return (
        <div className="space-y-4 rounded-2xl bg-white p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                    <h1 className="text-xl font-semibold text-slate-900">Calling campaigns</h1>
                    <Link href="/outreach/calling" className="text-sm text-[var(--color-primary)] hover:underline">Back to calling</Link>
                </div>
                <button type="button" className={btnPrimary} onClick={() => setEditing({ id: null })}>Create campaign</button>
            </div>
            <input type="search" aria-label="Search campaigns" placeholder="Search by name" className={cx(inputCls, "max-w-sm")} value={search} onChange={(e) => { setSearch(e.target.value); setPage(1) }} />
            {notice && <Banner tone="success">{notice}</Banner>}
            {error && <Banner tone="error">{error}</Banner>}
            {!data && !error && <Spinner />}
            {data && !items.length && <p className="text-sm text-slate-600">No calling campaigns here. Create one to call a group of customers.</p>}
            <div className="grid gap-4 xl:grid-cols-2">
                {items.map((c) => (
                    <CallingCampaignCard key={`${c.id}-${tick}`} campaign={c} onRun={() => ask("run", c)} onResults={() => setReport({ campaign: c })}
                        onSchedules={() => setSchedules(c)} onEdit={() => setEditing({ id: c.id })} onDelete={() => ask("delete", c)} />
                ))}
            </div>
            {data && data.total > LIMIT && <Pagination page={page} limit={LIMIT} total={data.total} itemCount={data.data.length} onPage={setPage} />}

            {editing && <CallingCampaignDialog campaignId={editing.id} onClose={() => setEditing(null)} onSaved={(m) => { setEditing(null); setNotice(m); reload() }} />}
            {report && <CallingRunReport campaign={report.campaign} initialRunId={report.runId} onClose={() => { setReport(null); reload() }} />}
            {schedules && <CampaignSchedulesPanel campaign={schedules} onClose={() => setSchedules(null)} onChanged={reload} />}
            {confirm && (
                <ConfirmModal
                    title={confirm.kind === "run" ? `Call ${confirm.campaign.customerCount} customers now?` : `Delete “${confirm.campaign.name}”?`}
                    tone={confirm.kind === "run" ? "primary" : "danger"}
                    confirmLabel={confirm.kind === "run" ? "Start calling" : "Delete campaign"}
                    busyLabel={confirm.kind === "run" ? "Starting…" : "Deleting…"}
                    busy={busy}
                    error={confirmError}
                    onConfirm={onConfirm}
                    onCancel={() => !busy && setConfirm(null)}
                >
                    <p>{confirm.kind === "run" ? "Real phone calls will be made and charged. They run one at a time, 10:00 to 19:00 IST." : "This also deletes its schedules, run history and reports."}</p>
                </ConfirmModal>
            )}
        </div>
    )
}