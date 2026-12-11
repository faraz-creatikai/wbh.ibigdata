"use client"

import React, { useCallback, useEffect, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import { ArrowLeft, History, Loader2, RotateCcw, Save, Timer, Webhook } from "lucide-react"

import {
    getOutreachWebhookSettings,
    saveOutreachWebhookSettings,
    getOutreachWebhookLogs,
    getWebhookTemplates,
} from "@/store/outreachcalling/outreachcalling"
import {
    OutreachWebhookLog,
    OutreachWebhookSetting,
    WebhookOutcome,
    WebhookTemplate,
} from "@/store/outreachcalling/outreachcalling.interface"

import { Btn, card, Collapsible, Modal, Toggle } from "./components/webhook-ui"
import { CHANNELS, ChannelDef, emptyForm, Form, fromSetting, OUTCOMES, RuleState, Slot, toPayload } from "./components/webhook-config"
import {
    ActivityTab, ChannelBar, DetectionFields, LogDetailsModal, OutcomeEditor, OutcomeRail, StatusBanner, TemplatePreviewModal,
} from "./components/webhook-sections"
import CustomerViewDialog from "@/app/component/popups/CustomerviewDialog"

export default function OutreachWebhookSettingsPage() {
    const [tab, setTab] = useState<"settings" | "activity">("settings")
    const [loading, setLoading] = useState(true)
    const [form, setForm] = useState<Form>(emptyForm())
    const [saved, setSaved] = useState(JSON.stringify(emptyForm()))
    const [setting, setSetting] = useState<OutreachWebhookSetting | null>(null)
    const [templates, setTemplates] = useState<WebhookTemplate[]>([])
    const [templatesError, setTemplatesError] = useState("")
    const [saving, setSaving] = useState(false)
    const [selected, setSelected] = useState<WebhookOutcome>("CONVERSATION")

    const [logs, setLogs] = useState<OutreachWebhookLog[]>([])
    const [logsLoading, setLogsLoading] = useState(false)
    const [logsLoaded, setLogsLoaded] = useState(false)
    const [viewCustomerId, setViewCustomerId] = useState<string | null>(null)

    const [preview, setPreview] = useState<WebhookTemplate | null>(null)
    const [openLog, setOpenLog] = useState<OutreachWebhookLog | null>(null)
    const [confirmDiscard, setConfirmDiscard] = useState(false)

    const dirty = JSON.stringify(form) !== saved
    const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }))
    const patchRule = (o: WebhookOutcome, p: Partial<RuleState>) =>
        setForm((f) => ({ ...f, rules: { ...f.rules, [o]: { ...f.rules[o], ...p } } }))

    // ---------- load ----------
    useEffect(() => {
        let alive = true
        Promise.all([getOutreachWebhookSettings(), getWebhookTemplates()]).then(([s, t]) => {
            if (!alive) return
            if (s.success) {
                const next = fromSetting(s.data)
                setSetting(s.data || null)
                setForm(next)
                setSaved(JSON.stringify(next))
            } else toast.error(s.message || "Could not load webhook settings")
            if (t.success) setTemplates((t.data || []).filter((x) => String(x.status).toLowerCase() === "active"))
            else setTemplatesError(t.message || "Could not load templates")
            setLoading(false)
        })
        return () => { alive = false }
    }, [])

    const loadLogs = useCallback(async () => {
        setLogsLoading(true)
        const res = await getOutreachWebhookLogs(100)
        setLogsLoading(false)
        setLogsLoaded(true)
        if (res.success) setLogs(res.data || [])
        else toast.error(res.message || "Could not load activity")
    }, [])

    useEffect(() => { if (tab === "activity" && !logsLoaded) loadLogs() }, [tab, logsLoaded, loadLogs])

    // warn before closing the tab with unsaved changes
    useEffect(() => {
        if (!dirty) return
        const h = (e: BeforeUnloadEvent) => { e.preventDefault(); e.returnValue = "" }
        window.addEventListener("beforeunload", h)
        return () => window.removeEventListener("beforeunload", h)
    }, [dirty])

    // ---------- actions ----------
    const save = async () => {
        setSaving(true)
        const res = await saveOutreachWebhookSettings(toPayload(form))
        setSaving(false)
        if (!res.success) return toast.error(res.message || "Could not save settings")
        setSaved(JSON.stringify(form))
        toast.success("Settings saved")
    }
    const discard = () => { setForm(JSON.parse(saved)); setConfirmDiscard(false) }

    // Smart-analysis-only results are hidden while it is off, so leave one if it is open
    const setUseAi = (useAi: boolean) => {
        patch({ useAi })
        if (!useAi && OUTCOMES.find((o) => o.id === selected)?.ai) setSelected("CONVERSATION")
    }
    const toggleChannel = (c: ChannelDef) => patch({ [c.key]: !form[c.key] } as Partial<Form>)
    const copyVar = (name: string) => {
        navigator.clipboard?.writeText(`{{${name}}}`).then(() => toast.success(`Copied {{${name}}}`), () => { })
    }

    // ---------- template lookups ----------
    const optionsFor = (c: ChannelDef) =>
        c.log === "whatsapp_meta"
            ? templates.filter((t) => t.type === "whatsapp" && t.metaStatus === "APPROVED") // official WhatsApp: Meta-approved only
            : templates.filter((t) => t.type === c.kind)
    const fallbackFor = (o: WebhookOutcome, slot: Slot) => {
        const r = setting?.rules?.find((x) => x.outcome === o)
        const ref = slot === "whatsappBaileysTemplateId" ? r?.whatsappBaileysTemplate : slot === "whatsappMetaTemplateId" ? r?.whatsappMetaTemplate : r?.emailTemplate
        return ref?.name
    }

    if (loading) return <div className="flex justify-center py-32"><Loader2 className="animate-spin text-slate-400" /></div>

    const current = OUTCOMES.find((o) => o.id === selected)!

    return (
        <div className="mx-auto w-full p-2  pb-28 bg-white rounded-2xl overflow-hidden text-slate-900">
            <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

            {/* ================= HEADER ================= */}
            <div className={` mb-5 overflow-hidden`}>
                <div className="flex flex-col gap-4  p-5 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-start gap-3.5">
                        <Link
                            href="/outreach/calling" aria-label="Back to calling"
                            onClick={(e: React.MouseEvent<HTMLAnchorElement>) => { if (dirty && !window.confirm("Discard unsaved changes?")) e.preventDefault() }}
                            className="mt-0.5 rounded-lg p-2 text-slate-500 hover:bg-white/70"
                        ><ArrowLeft size={18} /></Link>
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-[var(--color-primary-light)] bg-white text-[var(--color-primary)] shadow-sm"><Webhook size={22} /></div>
                        <div>
                            <h1 className="text-xl font-extrabold text-[var(--color-primary)]">Call follow-ups</h1>
                            <p className="mt-0.5 max-w-md text-xs font-medium text-slate-500">
                                When an AI call ends, we check what happened and send the customer the WhatsApp message or email you choose.
                            </p>
                        </div>
                    </div>

                    <div className="flex items-center gap-3 rounded-2xl border border-slate-200 bg-white px-4 py-3 shadow-sm">
                        <div className="text-right">
                            <p className="text-sm font-extrabold text-slate-900">{form.isEnabled ? "On" : "Off"}</p>
                            <p className="text-xs text-slate-500">{form.isEnabled ? "Sends after every call" : "Nothing is sent"}</p>
                        </div>
                        <Toggle on={form.isEnabled} onChange={(isEnabled) => patch({ isEnabled })} label="Turn call follow-ups on or off" />
                    </div>
                </div>

                <div role="tablist" className="flex gap-1 border-t border-slate-100 px-3">
                    {([["settings", "Setup", Webhook], ["activity", "Sent messages", History]] as const).map(([id, label, Icon]) => (
                        <button key={id} type="button" role="tab" aria-selected={tab === id} onClick={() => setTab(id)}
                            className={`relative flex cursor-pointer items-center gap-2 px-4 py-3 text-xs font-bold transition ${tab === id ? "text-[var(--color-primary)]" : "text-slate-500 hover:text-slate-800"}`}>
                            <Icon size={14} /> {label}
                            {tab === id && <span className="absolute inset-x-3 bottom-0 h-0.5 rounded-full bg-[var(--color-primary)]" />}
                        </button>
                    ))}
                </div>
            </div>

            {tab === "settings" ? (
                <div className="space-y-5">
                    <StatusBanner form={form} />

                    <ChannelBar form={form} onToggle={toggleChannel} />

                    {templatesError && <p className="rounded-xl bg-red-50 px-3 py-2 text-xs font-semibold text-red-700">{templatesError}</p>}

                    <div className="grid gap-5 lg:grid-cols-[340px_minmax(0,1fr)]">
                        <OutcomeRail form={form} selected={selected} onSelect={setSelected} onUseAi={setUseAi} />
                        <OutcomeEditor
                            form={form} o={current}
                            optionsFor={optionsFor} fallbackFor={fallbackFor}
                            onRule={patchRule} onSelect={setSelected} onUseAi={() => setUseAi(true)}
                            onPreview={setPreview} onCopyVar={copyVar}
                        />
                    </div>

                    <Collapsible
                        icon={Timer}
                        title="What counts as a real conversation?"
                        summary={`At least ${form.minDurationSec} sec long and ${form.minCallerTurns} customer ${form.minCallerTurns === 1 ? "reply" : "replies"}. Change only if results look wrong.`}
                    >
                        <DetectionFields form={form} onChange={patch} />
                    </Collapsible>
                </div>
            ) : (
                <ActivityTab logs={logs} loading={logsLoading} onRefresh={loadLogs} onOpen={setOpenLog} onViewCustomer={setViewCustomerId} />
            )}

            {/* ================= SAVE BAR ================= */}
            {dirty && tab === "settings" && (
                <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4">
                    <div className="flex w-full max-w-xl items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 px-4 py-3 shadow-2xl backdrop-blur">
                        <p className="flex items-center gap-2 text-xs font-bold text-amber-700"><span className="h-2 w-2 rounded-full bg-amber-500" /> Unsaved changes</p>
                        <div className="flex gap-2">
                            <Btn onClick={() => setConfirmDiscard(true)} disabled={saving}><RotateCcw size={13} /> Discard</Btn>
                            <Btn tone="primary" onClick={save} loading={saving}><Save size={13} /> Save changes</Btn>
                        </div>
                    </div>
                </div>
            )}

            {/* ================= DIALOGS ================= */}
            {confirmDiscard && (
                <Modal title="Discard changes?" sub="Your edits since the last save will be lost." onClose={() => setConfirmDiscard(false)}
                    footer={<><Btn onClick={() => setConfirmDiscard(false)}>Keep editing</Btn><Btn tone="danger" onClick={discard}>Discard changes</Btn></>}>
                    <p className="text-sm text-slate-600">Follow-ups will go back to the settings you saved last.</p>
                </Modal>
            )}
            {preview && <TemplatePreviewModal t={preview} onClose={() => setPreview(null)} />}
            {openLog && <LogDetailsModal l={openLog} onClose={() => setOpenLog(null)} />}

            <CustomerViewDialog isOpen={!!viewCustomerId} customerId={viewCustomerId} onClose={() => setViewCustomerId(null)} />
        </div>
    )
}