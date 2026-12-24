"use client"

import { useEffect, useState } from "react"
import CustomerSelector from "../CustomerSelector"
import { Banner, Field, ICONS, Icon, Spinner, btnPrimary, btnSecondary, inputCls } from "../CampaignUi"
import { createCampaign, getCampaignById, updateCampaign } from "@/store/masters/outreachcampaign/outreachcampaign"
import type { SelectedCustomers } from "@/store/masters/outreachcampaign/outreachcampaign.interface"
import { getOutreachAgents } from "@/store/outreachcalling/outreachcalling"
import type { OutreachVoiceAgent } from "@/store/outreachcalling/outreachcalling.interface"

export default function CallingCampaignDialog({ campaignId, onClose, onSaved }: {
    campaignId: string | null; onClose: () => void; onSaved: (message: string) => void
}) {
    const [name, setName] = useState("")
    const [description, setDescription] = useState("")
    const [agentId, setAgentId] = useState("")
    const [agents, setAgents] = useState<OutreachVoiceAgent[]>([])
    const [selected, setSelected] = useState<SelectedCustomers>(new Map())
    const [loading, setLoading] = useState(!!campaignId)
    const [loadFailed, setLoadFailed] = useState(false)
    const [saving, setSaving] = useState(false)
    const [error, setError] = useState<string | null>(null)

    useEffect(() => {
        getOutreachAgents(true).then((r) => {
            if (r.success && r.data) setAgents(r.data)
            else setError(r.message || "Couldn’t load calling agents")
        })
        if (!campaignId) return
        getCampaignById(campaignId).then((r) => {
            setLoading(false)
            if (!r.ok) { setLoadFailed(true); return setError(r.error.message) }
            const c = r.data.data
            setName(c.name)
            setDescription(c.description)
            setAgentId(c.aiAgentId ?? "")
            setSelected(new Map(c.customerIds.map((id) => [id, null])))
        })
    }, [campaignId])

    const agentOk = agents.some((a) => a.id === agentId)
    const canSave = !!name.trim() && agentOk && selected.size > 0 && !saving && !loading && !loadFailed

    const save = async () => {
        setSaving(true)
        setError(null)
        const payload = { name: name.trim(), description, channels: ["ai_calling" as const], aiAgentId: agentId, customerIds: [...selected.keys()] }
        const r = campaignId ? await updateCampaign(campaignId, payload) : await createCampaign(payload)
        setSaving(false)
        if (!r.ok) return setError(r.error.message)
        const removed = r.data.removedCustomers
        onSaved(`Saved “${r.data.data.name}”.` + (removed ? ` ${removed} customer(s) weren’t available to you and were left out.` : ""))
    }

    return (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 p-3">
            <div role="dialog" aria-modal="true" aria-label="Calling campaign" className="flex max-h-[92vh] w-full max-w-5xl flex-col rounded-2xl bg-white shadow-xl">
                <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
                    <h2 className="text-lg font-semibold text-slate-900">{campaignId ? "Edit calling campaign" : "New calling campaign"}</h2>
                    <button type="button" aria-label="Close" onClick={onClose} disabled={saving} className="cursor-pointer rounded-lg p-1.5 text-slate-500 hover:bg-slate-100">
                        <Icon d={ICONS.close} className="h-5 w-5" />
                    </button>
                </div>
                <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
                    {error && <Banner tone="error">{error}</Banner>}
                    {loading ? <Spinner /> : (
                        <>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field id="call-name" label="Campaign name">
                                    <input id="call-name" className={inputCls} maxLength={120} value={name} onChange={(e) => setName(e.target.value)} />
                                </Field>
                                <Field id="call-agent" label="Calling agent" hint="The agent decides the script and voice.">
                                    <select id="call-agent" className={inputCls} value={agentOk ? agentId : ""} onChange={(e) => setAgentId(e.target.value)}>
                                        <option value="">Choose an agent</option>
                                        {agents.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                                    </select>
                                </Field>
                            </div>
                            <CustomerSelector selected={selected} onChange={setSelected} needsPhone />
                        </>
                    )}
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
                    <p className="text-sm text-slate-600">{selected.size} selected</p>
                    <div className="flex gap-2">
                        <button type="button" className={btnSecondary} onClick={onClose} disabled={saving}>Cancel</button>
                        <button type="button" className={btnPrimary} onClick={save} disabled={!canSave}>{saving && <Spinner />}Save campaign</button>
                    </div>
                </div>
            </div>
        </div>
    )
}