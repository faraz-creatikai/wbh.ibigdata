"use client"

import React, { useMemo, useState } from "react"
import { AlertTriangle, Check, CheckCircle2, Clock, Copy, Eye, History, Info, Loader2, PhoneOff, RefreshCcw, Sparkles, XCircle } from "lucide-react"
import type { OutreachWebhookLog, WebhookChannel, WebhookOutcome, WebhookTemplate } from "@/store/outreachcalling/outreachcalling.interface"
import { Btn, card, highlightVars, Modal, Pill, Stepper, TemplatePicker, Toggle } from "./webhook-ui"
import {
    CHANNELS, ChannelDef, Form, OUTCOMES, OutcomeDef, RuleState, Slot, VARIABLES,
    channelsOn, effectiveRule, getWarnings, plain, sendingCount, sendsOn, when,
} from "./webhook-config"

// =====================================================================
// STATUS LINE: one sentence that says whether this will work
// =====================================================================
export const StatusBanner = ({ form }: { form: Form }) => {
    const warnings = getWarnings(form)
    if (warnings.length)
        return (
            <div role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-bold text-amber-800"><AlertTriangle size={16} /> Fix this before it works</p>
                <ul className="mt-1.5 list-disc space-y-0.5 pl-9 text-xs font-medium text-amber-800">{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
            </div>
        )
    if (!form.isEnabled)
        return (
            <div className="flex items-center gap-2.5 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-600">
                <Info size={16} /> Follow-ups are off. Set things up below, then switch them on at the top right.
            </div>
        )
    const n = channelsOn(form).length
    return (
        <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
            <CheckCircle2 size={16} /> Working: {sendingCount(form)} of {OUTCOMES.length} call results send a message, on {n} {n === 1 ? "channel" : "channels"}.
        </div>
    )
}

// =====================================================================
// STEP 1: CHANNELS
// =====================================================================
export const ChannelBar = ({ form, onToggle }: { form: Form; onToggle: (c: ChannelDef) => void }) => (
    <section className={` p-5`}>
        <h2 className="text-sm font-extrabold text-slate-900">Where should messages go?</h2>
        <p className="mb-4 mt-0.5 text-xs text-slate-500">Pick one or more. Each channel sends its own message.</p>
        <div className="grid gap-3 md:grid-cols-3">
            {CHANNELS.map((c) => {
                const on = form[c.key]
                return (
                    <button
                        key={c.key} type="button" aria-pressed={on} onClick={() => onToggle(c)}
                        className={`flex cursor-pointer items-start gap-3 rounded-2xl border p-3.5 text-left transition ${on ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]/40" : "border-slate-200 hover:border-slate-300"}`}
                    >
                        <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${c.tone}`}><c.icon size={19} /></span>
                        <span className="min-w-0 flex-1">
                            <span className="block text-sm font-bold text-slate-900">{c.title}</span>
                            <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">{c.desc}</span>
                        </span>
                        <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition ${on ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-300"}`}>
                            {on && <Check size={12} strokeWidth={3} />}
                        </span>
                    </button>
                )
            })}
        </div>
        {form.whatsappMetaEnabled && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
                <Info size={14} className="mt-0.5 shrink-0" /> Connect your official WhatsApp (Meta) account first, otherwise saving is refused.
            </p>
        )}

        {form.whatsappBaileysEnabled && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
                <Info size={14} className="mt-0.5 shrink-0" /> Connect your baileys WhatsApp account first, otherwise saving is refused.
            </p>
        )}
        {form.emailEnabled && (
            <p className="mt-3 flex items-start gap-2 rounded-xl bg-sky-50 px-3 py-2 text-xs font-medium text-sky-800">
                <Info size={14} className="mt-0.5 shrink-0" /> Connect your email account first, otherwise saving is refused.
            </p>
        )}
    </section>
)

// =====================================================================
// STEP 2 (left): LIST OF CALL RESULTS, each showing what it will send
// =====================================================================
const RailItem = ({ o, form, selected, onSelect }: { o: OutcomeDef; form: Form; selected: boolean; onSelect: () => void }) => {
    const sends = sendsOn(form, o.id)
    const borrowed = !!o.inherits && !form.rules[o.id].custom
    const anyChannel = channelsOn(form).length > 0

    let sub = "Nothing sent"
    let subTone = "text-slate-400"
    if (!anyChannel) sub = "No channel on"
    else if (sends.length) {
        sub = borrowed ? "Same as conversation" : sends.map((c) => c.short).join(", ")
        subTone = "text-slate-500"
    }

    return (
        <button
            type="button" aria-current={selected} onClick={onSelect}
            className={`flex w-full cursor-pointer items-center gap-3 rounded-xl px-3 py-2.5 text-left transition ${selected ? "bg-[var(--color-primary-lighter)] ring-1 ring-[var(--color-primary-light)]" : "hover:bg-slate-50"}`}
        >
            <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${o.tone}`}><o.icon size={17} /></span>
            <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-bold text-slate-900">{o.title}</span>
                <span className={`block truncate text-xs ${subTone}`}>{sub}</span>
            </span>
            {sends.length > 0 && (
                <span className="flex shrink-0 -space-x-1.5">
                    {sends.map((c) => (
                        <span key={c.key} title={c.short} className={`flex h-6 w-6 items-center justify-center rounded-full ring-2 ring-white ${c.tone}`}><c.icon size={12} /></span>
                    ))}
                </span>
            )}
        </button>
    )
}

export const OutcomeRail = ({ form, selected, onSelect, onUseAi }: { form: Form; selected: WebhookOutcome; onSelect: (id: WebhookOutcome) => void; onUseAi: (v: boolean) => void }) => (
    <aside className={`${card} p-2 lg:sticky lg:top-4`}>
        <p className="px-3 pb-1 pt-3 text-sm font-extrabold text-slate-900">When the call ends…</p>
        <p className="px-3 pb-2 text-xs text-slate-500">Choose a result to set what gets sent.</p>
        <div className="space-y-0.5">
            {OUTCOMES.filter((o) => !o.ai).map((o) => <RailItem key={o.id} o={o} form={form} selected={selected === o.id} onSelect={() => onSelect(o.id)} />)}
        </div>

        <div className="mx-1 mt-3 rounded-xl border border-violet-100 bg-violet-50/50 p-1.5">
            <div className="flex items-start gap-3 px-2 py-2">
                {/*  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-100 text-violet-600"><Sparkles size={15} /></span> */}
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg  text-violet-600"><img src="/taskbot.png" alt="Ai" /></span>
                <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">Smart analysis</p>
                    <p className="text-xs leading-relaxed text-slate-500">AI reads the call to tell if the customer is interested, wants a callback or said no.</p>
                </div>
                <Toggle on={form.useAi} onChange={onUseAi} label="Smart analysis" />
            </div>
            {form.useAi ? (
                <div className="space-y-0.5">
                    {OUTCOMES.filter((o) => o.ai).map((o) => <RailItem key={o.id} o={o} form={form} selected={selected === o.id} onSelect={() => onSelect(o.id)} />)}
                </div>
            ) : (
                <p className="px-2 pb-2 text-xs text-slate-500">Turn on to also set messages for Interested, Wants a callback and Not interested.</p>
            )}
        </div>
    </aside>
)

// =====================================================================
// STEP 2 (right): EDITOR FOR ONE CALL RESULT
// =====================================================================
const ChannelRow = ({ c, value, options, fallbackName, onChange, onPreview }: {
    c: ChannelDef
    value: string | null
    options: WebhookTemplate[]
    fallbackName?: string
    onChange: (id: string | null) => void
    onPreview: (t: WebhookTemplate) => void
}) => {
    const cur = options.find((o) => o.id === value)
    return (
        <div className="rounded-2xl border border-slate-200 p-4">
            <p className="mb-2 flex items-center gap-2 text-sm font-bold text-slate-900">
                <span className={`flex h-7 w-7 items-center justify-center rounded-lg ${c.tone}`}><c.icon size={14} /></span> {c.title}
            </p>
            <TemplatePicker
                value={value} options={options} fallbackName={fallbackName} onChange={onChange}
                placeholder="Choose a template"
                emptyText={c.log === "whatsapp_meta" ? "No Meta-approved templates yet. Submit one for review on the WhatsApp templates page." : undefined}
            />
            {cur && (cur.body || cur.subject) && (
                <button type="button" onClick={() => onPreview(cur)} className="mt-2 block w-full cursor-pointer rounded-lg bg-slate-50 px-3 py-2 text-left hover:bg-slate-100">
                    <span className="block truncate text-xs text-slate-600">{plain(cur.subject || cur.body)}</span>
                    <span className="text-[11px] font-bold text-[var(--color-primary)]">Preview full message</span>
                </button>
            )}
        </div>
    )
}

const VariableChips = ({ onCopy, showAi }: { onCopy: (name: string) => void; showAi: boolean }) => (
    <div className="rounded-2xl bg-slate-50 p-4">
        <p className="text-xs font-bold text-slate-700">Personalise with variables</p>
        <p className="mb-3 mt-0.5 text-xs text-slate-500">Click to copy, then paste it into your template. Unknown or empty variables are left blank. Official WhatsApp fills its own.</p>
        <div className="flex flex-wrap gap-1.5">
            {VARIABLES.filter((v) => showAi || !v.ai).map((v) => (
                <button key={v.name} type="button" title={v.hint} onClick={() => onCopy(v.name)} className={`group inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-2 py-1 text-xs font-semibold transition ${v.ai ? "border-violet-200 bg-violet-50 text-violet-700 hover:border-violet-300" : "border-slate-200 bg-white text-slate-700 hover:border-[var(--color-primary-light)] hover:text-[var(--color-primary)]"}`}>
                    {`{{${v.name}}}`}
                    {v.ai && <Sparkles size={11} />}
                    <Copy size={11} className="text-slate-300 group-hover:text-current" />
                </button>
            ))}
        </div>
        <p className="mt-3 flex items-center gap-1.5 text-xs text-slate-500">
            <Sparkles size={11} className="text-violet-500" />
            {showAi ? "Purple ones are filled by Smart analysis." : "Visit day, visit time, requirement and summary appear when Smart analysis is on."}
        </p>
    </div>
)

// Tells the user how Smart analysis affects this result. AI-only results are hidden while it is off, so they need no note.
const ModeNote = ({ o, useAi, onUseAi }: { o: OutcomeDef; useAi: boolean; onUseAi: () => void }) => {
    if (o.ai) return null
    const isConv = o.id === "CONVERSATION"
    const tone = isConv ? "bg-violet-50 text-violet-800" : "bg-slate-50 text-slate-600"
    return (
        <p className={`mt-4 flex flex-wrap items-start gap-x-3 gap-y-1 rounded-xl px-3 py-2.5 text-xs font-semibold ${tone}`}>
            <span className="flex items-start gap-1.5">
                {isConv ? <Sparkles size={13} className="mt-0.5 shrink-0" /> : <Info size={13} className="mt-0.5 shrink-0" />}
                {!isConv
                    ? "Works the same with Smart analysis on or off."
                    : useAi
                        ? "Smart analysis is on. This goes to conversations that are not sorted as Interested, Callback or Not interested. Interested and Callback also use it unless they have their own message. Not interested customers get nothing from it."
                        : "Everyone who had a real conversation gets this. Turn on Smart analysis to send different messages to interested, callback or not-interested customers."}
            </span>
            {isConv && !useAi && <button type="button" onClick={onUseAi} className="cursor-pointer font-bold underline">Turn on Smart analysis</button>}
        </p>
    )
}

export const OutcomeEditor = ({ form, o, optionsFor, fallbackFor, onRule, onSelect, onUseAi, onPreview, onCopyVar }: {
    form: Form
    o: OutcomeDef
    optionsFor: (c: ChannelDef) => WebhookTemplate[]
    fallbackFor: (o: WebhookOutcome, slot: Slot) => string | undefined
    onRule: (o: WebhookOutcome, p: Partial<RuleState>) => void
    onSelect: (id: WebhookOutcome) => void
    onUseAi: () => void
    onPreview: (t: WebhookTemplate) => void
    onCopyVar: (name: string) => void
}) => {
    const on = channelsOn(form)
    const r = form.rules[o.id]
    const borrowed = !!o.inherits && !r.custom
    const eff = effectiveRule(form, o.id)
    const inheritedFrom = borrowed ? OUTCOMES.find((x) => x.id === "CONVERSATION")! : null

    return (
        <section className={` p-5`}>
            <div className="flex items-start gap-3.5">
                <span className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${o.tone}`}><o.icon size={22} /></span>
                <div className="min-w-0 flex-1">
                    <h2 className="flex flex-wrap items-center gap-2 text-lg font-extrabold text-slate-900">
                        {o.title}
                        {o.ai && <Pill tone="bg-violet-50 text-violet-700"><Sparkles size={10} /> Smart analysis</Pill>}
                    </h2>
                    <p className="mt-0.5 max-w-xl text-xs leading-relaxed text-slate-500">{o.desc}{o.id === "CONVERSATION" && form.useAi ? " Interested and Callback use this message unless you give them their own." : ""}</p>
                </div>
            </div>

            <ModeNote o={o} useAi={form.useAi} onUseAi={onUseAi} />

            {on.length === 0 ? (
                <div className="mt-5 rounded-2xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
                    <p className="text-sm font-bold text-slate-700">No channel is on yet</p>
                    <p className="mt-1 text-xs text-slate-500">Choose at least one channel above, then pick templates here.</p>
                </div>
            ) : (
                <div className="mt-5 space-y-4">
                    {o.inherits && (
                        <div className="inline-flex rounded-xl bg-slate-100 p-1" role="group" aria-label="Message source">
                            {([[false, "Same as Had a conversation"], [true, "Its own message"]] as const).map(([val, label]) => (
                                <button key={label} type="button" aria-pressed={r.custom === val} onClick={() => onRule(o.id, { custom: val })} className={`cursor-pointer rounded-lg px-3.5 py-1.5 text-xs font-bold transition ${r.custom === val ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`}>{label}</button>
                            ))}
                        </div>
                    )}

                    {borrowed && inheritedFrom ? (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4">
                            <p className="text-sm font-semibold text-slate-800">
                                {sendsOn(form, o.id).length
                                    ? `Sends the same message as "${inheritedFrom.title}" on ${sendsOn(form, o.id).map((c) => c.short).join(", ")}.`
                                    : `"${inheritedFrom.title}" has no message yet, so nothing is sent.`}
                            </p>
                            <div className="mt-3 flex flex-wrap gap-2">
                                <Btn onClick={() => onSelect("CONVERSATION")}>Edit that message</Btn>
                                <Btn onClick={() => onRule(o.id, { custom: true })}>Write a different one</Btn>
                            </div>
                        </div>
                    ) : (
                        <>
                            <div className="grid gap-3 xl:grid-cols-2">
                                {on.map((c) => (
                                    <ChannelRow
                                        key={c.key} c={c} value={r[c.slot]} options={optionsFor(c)} fallbackName={fallbackFor(o.id, c.slot)}
                                        onChange={(id) => onRule(o.id, { [c.slot]: id } as Partial<RuleState>)} onPreview={onPreview}
                                    />
                                ))}
                            </div>
                            {!on.some((c) => !!eff[c.slot]) && (
                                <p className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2.5 text-xs font-semibold text-slate-500">
                                    <PhoneOff size={13} /> Nothing is sent for this result. Pick a template on any channel to change that.
                                </p>
                            )}
                        </>
                    )}

                    <VariableChips onCopy={onCopyVar} showAi={form.useAi} />
                </div>
            )}
        </section>
    )
}

// =====================================================================
// ADVANCED: CALL DETECTION
// =====================================================================
export const DetectionFields = ({ form, onChange }: { form: Form; onChange: (p: Partial<Form>) => void }) => (
    <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-sm font-bold text-slate-900">Shortest real call</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">Answered calls shorter than this count as &ldquo;Picked up, no real talk&rdquo;.</p>
            <Stepper value={form.minDurationSec} onChange={(minDurationSec) => onChange({ minDurationSec })} min={0} max={600} step={5} unit="sec" />
        </div>
        <div className="rounded-2xl border border-slate-200 p-4">
            <p className="text-sm font-bold text-slate-900">Fewest customer replies</p>
            <p className="mb-3 mt-0.5 text-xs text-slate-500">If the customer replied fewer times than this, it also counts as &ldquo;no real talk&rdquo;.</p>
            <Stepper value={form.minCallerTurns} onChange={(minCallerTurns) => onChange({ minCallerTurns })} min={0} max={20} step={1} unit="replies" />
        </div>
    </div>
)

// =====================================================================
// DIALOGS
// =====================================================================
export const TemplatePreviewModal = ({ t, onClose }: { t: WebhookTemplate; onClose: () => void }) => (
    <Modal title={t.name} sub={t.type === "email" ? "Email template" : "WhatsApp template"} wide onClose={onClose} footer={<Btn onClick={onClose}>Close</Btn>}>
        {t.subject && (
            <div className="mb-4">
                <p className="mb-1 text-xs font-bold text-slate-400">Subject</p>
                <p className="text-sm font-semibold text-slate-900">{highlightVars(t.subject)}</p>
            </div>
        )}
        <p className="mb-1 text-xs font-bold text-slate-400">Message</p>
        <div className="whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800">
            {t.body ? highlightVars(plain(t.body)) : <span className="text-slate-400">No preview available for this template.</span>}
        </div>
    </Modal>
)

export const LogDetailsModal = ({ l, onClose }: { l: OutreachWebhookLog; onClose: () => void }) => (
    <Modal title="Follow-up details" sub={when(l.createdAt)} onClose={onClose} footer={<Btn onClick={onClose}>Close</Btn>}>
        <dl className="space-y-3">
            {([
                ["Channel", CHANNELS.find((c) => c.log === l.channel)?.short || l.channel],
                ["Call result", OUTCOMES.find((o) => o.id === l.outcome)?.title || l.outcome],
                ["Status", l.status],
                ["Provider", l.provider || "-"],
                ["Smart analysis", l.aiUsed ? "Used" : "Not used"],
                ["Call ID", l.callId],
            ] as const).map(([k, v]) => (
                <div key={k} className="flex items-start justify-between gap-4 border-b border-slate-100 pb-2">
                    <dt className="text-xs font-semibold text-slate-500">{k}</dt>
                    <dd className="break-all text-right text-xs font-bold capitalize text-slate-900">{v}</dd>
                </div>
            ))}
        </dl>
        {l.error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 p-3">
                <p className="mb-1 flex items-center gap-1.5 text-xs font-bold text-red-700"><XCircle size={13} /> Why it failed</p>
                <p className="break-words text-xs text-red-800">{l.error}</p>
            </div>
        )}
    </Modal>
)

// =====================================================================
// ACTIVITY TAB
// =====================================================================
const Chip = ({ active, onClick, children, dark }: { active: boolean; onClick: () => void; children: React.ReactNode; dark?: boolean }) => (
    <button type="button" aria-pressed={active} onClick={onClick} className={`cursor-pointer rounded-full border px-3 py-1 text-xs font-bold transition ${active ? (dark ? "border-slate-800 bg-slate-800 text-white" : "border-[var(--color-primary)] bg-[var(--color-primary)] text-white") : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"}`}>{children}</button>
)

export const ActivityTab = ({ logs, loading, onRefresh, onOpen, onViewCustomer }: { logs: OutreachWebhookLog[]; loading: boolean; onRefresh: () => void; onOpen: (l: OutreachWebhookLog) => void; onViewCustomer: (customerId: string) => void }) => {
    const [channel, setChannel] = useState<"all" | WebhookChannel>("all")
    const [status, setStatus] = useState<"all" | OutreachWebhookLog["status"]>("all")

    const stats = useMemo(() => [
        { label: "Sent", value: logs.filter((l) => l.status === "sent").length, tone: "text-emerald-600", icon: CheckCircle2 },
        { label: "Failed", value: logs.filter((l) => l.status === "failed").length, tone: "text-red-600", icon: XCircle },
        { label: "In progress", value: logs.filter((l) => l.status === "processing").length, tone: "text-amber-600", icon: Clock },
    ], [logs])
    const shown = logs.filter((l) => (channel === "all" || l.channel === channel) && (status === "all" || l.status === status))

    return (
        <div className="space-y-4">
            <div className="grid grid-cols-3 gap-3">
                {stats.map((s) => (
                    <div key={s.label} className={`${card} flex items-center gap-3 px-4 py-3`}>
                        <s.icon size={20} className={s.tone} />
                        <div>
                            <p className="text-xl font-extrabold text-slate-900">{s.value}</p>
                            <p className="text-xs font-medium text-slate-500">{s.label}</p>
                        </div>
                    </div>
                ))}
            </div>

            <div className={`${card} p-4`}>
                <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center gap-1.5">
                            {([["all", "All channels"], ["whatsapp_baileys", "WhatsApp (baileys)"], ["whatsapp_meta", "WhatsApp (official)"], ["email", "Email"]] as const).map(([id, label]) => (
                                <Chip key={id} active={channel === id} onClick={() => setChannel(id)}>{label}</Chip>
                            ))}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5">
                            {([["all", "Any status"], ["sent", "Sent"], ["failed", "Failed"], ["processing", "In progress"]] as const).map(([id, label]) => (
                                <Chip key={id} dark active={status === id} onClick={() => setStatus(id)}>{label}</Chip>
                            ))}
                        </div>
                    </div>
                    <button type="button" onClick={onRefresh} disabled={loading} className="flex cursor-pointer items-center gap-1.5 text-xs font-bold text-slate-500 hover:text-[var(--color-primary)] disabled:opacity-50">
                        <RefreshCcw size={13} className={loading ? "animate-spin" : ""} /> Refresh
                    </button>
                </div>

                {loading && !logs.length ? (
                    <div className="space-y-2">{[1, 2, 3].map((i) => <div key={i} className="h-16 animate-pulse rounded-xl bg-slate-100" />)}</div>
                ) : shown.length === 0 ? (
                    <div className="py-14 text-center">
                        <History className="mx-auto mb-2 text-slate-300" size={30} />
                        <p className="text-sm font-bold text-slate-700">{logs.length ? "Nothing matches these filters" : "No follow-ups sent yet"}</p>
                        <p className="mt-1 text-xs text-slate-500">{logs.length ? "Try a different filter." : "Messages sent after calls will show up here."}</p>
                    </div>
                ) : (
                    <ul className="space-y-2">
                        {shown.map((l) => {
                            const ch = CHANNELS.find((c) => c.log === l.channel)
                            const oc = OUTCOMES.find((o) => o.id === l.outcome)
                            return (
                               <li key={l.id} className="flex items-stretch gap-2">
                                    <button type="button" onClick={() => onOpen(l)} className="flex w-full cursor-pointer items-center gap-3 rounded-xl border border-slate-200 px-3.5 py-3 text-left transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)]/20">
                                        {ch && <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${ch.tone}`}><ch.icon size={16} /></span>}
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-bold text-slate-900">{ch?.short || l.channel}</span>
                                            <span className="block truncate text-xs text-slate-500">{oc?.title || l.outcome}, {when(l.createdAt)}{l.aiUsed ? ", Smart analysis" : ""}</span>
                                            {l.status === "failed" && l.error && <span className="mt-0.5 block truncate text-xs font-medium text-red-600">{l.error}</span>}
                                        </span>
                                        {l.status === "sent" && <Pill tone="bg-emerald-50 text-emerald-700"><CheckCircle2 size={11} /> Sent</Pill>}
                                        {l.status === "failed" && <Pill tone="bg-red-50 text-red-700"><XCircle size={11} /> Failed</Pill>}
                                        {l.status === "processing" && <Pill tone="bg-amber-50 text-amber-700"><Loader2 size={11} className="animate-spin" /> Sending</Pill>}
                                    </button>
                                     {l.customerId && (
        <button type="button" title="View customer" onClick={() => onViewCustomer(l.customerId as string)}
            className="flex shrink-0 cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 px-3 text-xs font-bold text-slate-600 hover:text-[var(--color-primary)]">
            <Eye size={15} /> <span className="hidden sm:inline">Customer</span>
        </button>
    )}
                                </li>
                            )
                        })}
                    </ul>
                )}
            </div>
        </div>
    )
}