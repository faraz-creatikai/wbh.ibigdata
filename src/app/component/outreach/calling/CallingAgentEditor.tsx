"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import { ArrowLeft, Check, ChevronDown, Loader2, Mic, Pause, Phone, PhoneOff, Play, Search, Send, Square, User, MessageSquare, Settings2, PhoneForwarded, X } from "lucide-react"
import {
    getOutreachAgents, getOutreachVoices, createOutreachAgent, updateOutreachAgent,
    startOutreachCall, getOutreachCalls,
} from "@/store/outreachcalling/outreachcalling"
import {
    CreateOutreachAgentPayload, OutreachCallLog, OutreachTranscriptTurn, OutreachVoice,
} from "@/store/outreachcalling/outreachcalling.interface"
import { COUNTRY_CODES, DEFAULT_COUNTRY_CODE } from "@/app/utils/countryCodes"
import LeadFieldsSection, { cleanLeadFields } from "./LeadFieldsSection"
import GreetingField from "./GreetingField"

const LIST = "/outreach/calling/agents"
const MODEL = "sarvam-105b-conversations"

// =====================================================================
// VOICE LIST ORDER  <-- edit this block to change the voice dropdown
// =====================================================================
// Voices show in the dropdown in the order listed here.
// Write each as "Name" or "Name|language" (use the language when two voices share a name,
// e.g. "Simran|hi" and "Simran|en"). A name without a language matches every voice with that name.
// Voices not listed here appear after these, in the order the API returns them.
// To move a voice: cut its line and paste it where you want it.
const VOICE_ORDER = [
    "Simran|hi",
    "Priya M1",
    "Anika M1",
    "Riya M1",
    "Kavya M1",
]

// Voice pre-selected for NEW agents (same "Name|language" format).
// Falls back to the first voice in the dropdown if not found.
const DEFAULT_VOICE = "Simran|hi"

const voiceMatches = (entry: string, v: OutreachVoice) => {
    const [name, lang] = entry.split("|").map((x) => x.trim().toLowerCase())
    return v.name.toLowerCase() === name && (!lang || v.language.toLowerCase() === lang)
}
const sortVoices = (list: OutreachVoice[]) => {
    const rank = (v: OutreachVoice) => {
        const i = VOICE_ORDER.findIndex((e) => voiceMatches(e, v))
        return i === -1 ? VOICE_ORDER.length : i
    }
    return [...list].sort((a, b) => rank(a) - rank(b)) // stable: unlisted voices keep API order
}
const defaultVoiceId = (sorted: OutreachVoice[]) =>
    (sorted.find((v) => voiceMatches(DEFAULT_VOICE, v)) || sorted[0])?.id || ""
const START = "### CALL ACTIONS (managed from the Call Actions panel)"
const END = "### END CALL ACTIONS"
const END_P = "- END THE CALL when: ", END_S = " -> finish your reply with [END_CALL]"
const TRF_P = "- TRANSFER TO A HUMAN when: ", TRF_S = " -> finish your reply with [TRANSFER_CALL]"

const EMPTY = {
    name: "", language: "hinglish", ttsVoiceId: "", greetingMessage: "", systemPrompt: "",
    endOn: false, endWhen: "", maxSec: "", trfOn: false, trfWhen: "", trfNumber: "", trfSec: "",
    leadFields: [] as string[],
}
type Form = typeof EMPTY

const fromAgent = (a: any): Form => {
    const p: string = a.systemPrompt || ""
    const s = p.indexOf(START), e = p.indexOf(END)
    const has = s !== -1 && e > s
    const lines = has ? p.slice(s, e).split(/\r?\n/) : []
    const grab = (pre: string, suf: string) =>
        lines.find((l) => l.startsWith(pre))?.slice(pre.length).replace(suf, "").trim() || ""
    const endWhen = grab(END_P, END_S)
    return {
        name: a.name, language: a.language || "hinglish", ttsVoiceId: a.ttsVoiceId || "",
        greetingMessage: a.greetingMessage || "",
        systemPrompt: has ? (p.slice(0, s) + p.slice(e + END.length)).trim() : p,
        endOn: !!endWhen || !!a.maxCallDurationSec, endWhen,
        maxSec: String(a.maxCallDurationSec ?? ""),
        trfOn: !!a.transferNumber, trfWhen: grab(TRF_P, TRF_S),
        trfNumber: a.transferNumber || "", trfSec: String(a.transferAfterSec ?? ""),
        leadFields: cleanLeadFields(a.leadFields),
    }
}

// Returns an error message, or the API payload
const toPayload = (f: Form): string | CreateOutreachAgentPayload => {
    if (!f.name.trim() || !f.systemPrompt.trim()) return "Agent name and system prompt are required"
    const maxSec = f.endOn && f.maxSec ? Number(f.maxSec) : null
    const trfSec = f.trfOn && f.trfSec ? Number(f.trfSec) : null
    const num = f.trfOn ? f.trfNumber.replace(/[\s()-]/g, "") : ""
    if (f.trfOn && !/^\+?\d{8,15}$/.test(num)) return "Enter a transfer number with country code"
    if (maxSec !== null && (!Number.isInteger(maxSec) || maxSec < 10)) return "Auto-cut must be at least 10 seconds"
    if (trfSec !== null && (!Number.isInteger(trfSec) || trfSec < 5)) return "Auto-transfer must be at least 5 seconds"
    if (trfSec !== null && maxSec !== null && trfSec >= maxSec) return "Auto-transfer must come before auto-cut"

    const one = (t: string) => t.trim().replace(/\s*\n\s*/g, " ")
    const lines: string[] = []
    if (f.endOn && f.endWhen.trim()) lines.push(END_P + one(f.endWhen) + END_S)
    if (f.trfOn && f.trfWhen.trim()) lines.push(TRF_P + one(f.trfWhen) + TRF_S)
    const base = f.systemPrompt.trim()
    return {
        name: f.name.trim(), language: f.language, ttsVoiceId: f.ttsVoiceId, llmModel: MODEL,
        greetingMessage: f.greetingMessage.trim() || null,
        systemPrompt: lines.length ? `${base}\n\n${START}\n${lines.join("\n")}\n${END}` : base,
        maxCallDurationSec: maxSec, transferNumber: num || null, transferAfterSec: trfSec,
        leadFields: f.leadFields,
    }
}

const input = "w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 shadow-sm transition focus:border-[var(--color-primary)] focus:outline-none focus:ring-4 focus:ring-[var(--color-primary-lighter)]"
const primary = "inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--color-primary)] px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-[var(--color-primary-dark)] disabled:opacity-40 cursor-pointer disabled:cursor-default"

type Opt = { value: string; label: string; hint?: string }

// Searchable dropdown. Click to open, type to filter, arrow keys + Enter to pick, Esc to close.
const Combo = ({ value, options, onChange, searchable = true, placeholder = "Select" }: {
    value: string; options: Opt[]; onChange: (v: string) => void; searchable?: boolean; placeholder?: string
}) => {
    const [open, setOpen] = useState(false)
    const [q, setQ] = useState("")
    const [hi, setHi] = useState(0)
    const root = useRef<HTMLDivElement>(null)
    const list = useRef<HTMLUListElement>(null)
    const search = useRef<HTMLInputElement>(null)

    const term = q.trim().toLowerCase()
    const shown = term ? options.filter((o) => `${o.label} ${o.hint || ""}`.toLowerCase().includes(term)) : options
    const cur = options.find((o) => o.value === value)

    const close = () => { setOpen(false); setQ("") }
    const pick = (o?: Opt) => { if (o) onChange(o.value); close() }
    const openList = () => {
        setHi(Math.max(0, options.findIndex((o) => o.value === value)))
        setOpen(true)
    }

    useEffect(() => {
        if (!open) return
        const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) close() }
        document.addEventListener("mousedown", out)
        return () => document.removeEventListener("mousedown", out)
    }, [open])

    useEffect(() => { if (open) search.current?.focus() }, [open])
    useEffect(() => { list.current?.children[hi]?.scrollIntoView({ block: "nearest" }) }, [hi, open])

    const onKey = (e: React.KeyboardEvent) => {
        if (e.key === "ArrowDown") { e.preventDefault(); if (!open) openList(); else setHi((i) => Math.min(i + 1, shown.length - 1)) }
        else if (e.key === "ArrowUp") { e.preventDefault(); setHi((i) => Math.max(i - 1, 0)) }
        else if (e.key === "Enter" && open) { e.preventDefault(); pick(shown[hi]) }
        else if (e.key === "Escape" && open) { e.preventDefault(); close() }
        else if (e.key === "Tab") close()
    }

    return (
        <div ref={root} className="relative" onKeyDown={onKey}>
            <button type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => (open ? close() : openList())}
                className={`${input} flex items-center justify-between gap-2 text-left cursor-pointer ${open ? "!border-[var(--color-primary)] !ring-4 !ring-[var(--color-primary-lighter)]" : ""}`}>
                <span className="flex min-w-0 items-baseline gap-2">
                    <span className={`truncate ${cur ? "" : "text-slate-400"}`}>{cur?.label || placeholder}</span>
                    {cur?.hint && <span className="truncate text-xs text-slate-400">{cur.hint}</span>}
                </span>
                <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>

            {open && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
                    {searchable && (
                        <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
                            <Search size={14} className="shrink-0 text-slate-400" />
                            <input ref={search} value={q} onChange={(e) => { setQ(e.target.value); setHi(0) }} placeholder="Search..."
                                className="w-full bg-transparent text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none" />
                        </div>
                    )}
                    <ul ref={list} role="listbox" className="max-h-60 overflow-y-auto p-1">
                        {!shown.length && <li className="px-3 py-6 text-center text-xs text-slate-400">No match</li>}
                        {shown.map((o, i) => {
                            const sel = o.value === value
                            return (
                                <li key={o.value} role="option" aria-selected={sel}
                                    onMouseEnter={() => setHi(i)} onMouseDown={(e) => e.preventDefault()} onClick={() => pick(o)}
                                    className={`flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm ${i === hi ? "bg-[var(--color-primary-lighter)]" : ""} ${sel ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                                    <span className="flex min-w-0 items-baseline gap-2">
                                        <span className="truncate">{o.label}</span>
                                        {o.hint && <span className="truncate text-xs font-normal text-slate-400">{o.hint}</span>}
                                    </span>
                                    {sel && <Check size={15} className="shrink-0 text-[var(--color-primary)]" />}
                                </li>
                            )
                        })}
                    </ul>
                </div>
            )}
        </div>
    )
}

// Free sample clip, if the voices API provides one (playing a URL costs no TTS credits)
const sampleOf = (v: any): string =>
    v?.previewUrl || v?.preview_url || v?.sampleUrl || v?.sample_url || v?.sample_audio_url || v?.sampleAudioUrl || v?.audio_url || v?.demo_url || ""

// Voice picker dialog: search, preview, choose
const VoicePicker = ({ value, voices, onChange }: { value: string; voices: OutreachVoice[]; onChange: (id: string) => void }) => {
    const [open, setOpen] = useState(false)
    const [q, setQ] = useState("")
    const [pending, setPending] = useState(value)
    const [playing, setPlaying] = useState("")
    const player = useRef<HTMLAudioElement | null>(null)

    const stopAudio = () => { player.current?.pause(); player.current = null; setPlaying("") }
    const close = () => { stopAudio(); setOpen(false); setQ("") }
    const show = () => { setPending(value); setOpen(true) }
    useEffect(() => () => { player.current?.pause() }, [])
    useEffect(() => {
        if (!open) return
        const k = (e: KeyboardEvent) => { if (e.key === "Escape") close() }
        document.addEventListener("keydown", k)
        return () => document.removeEventListener("keydown", k)
    }, [open])

    const play = (v: OutreachVoice) => {
        if (playing === v.id) return stopAudio()
        stopAudio()
        const a = new Audio(sampleOf(v))
        player.current = a
        a.onended = () => setPlaying("")
        a.onerror = () => { setPlaying(""); toast.error("Could not play sample") }
        a.play().then(() => setPlaying(v.id)).catch(() => setPlaying(""))
    }

    const cur = voices.find((v) => v.id === value)
    const term = q.trim().toLowerCase()
    const shown = term ? voices.filter((v) => `${v.name} ${v.language} ${v.model}`.toLowerCase().includes(term)) : voices

    return (
        <>
            <button type="button" onClick={show} className={`${input} flex items-center justify-between gap-2 text-left cursor-pointer`}>
                <span className="flex min-w-0 items-baseline gap-2">
                    <span className={`truncate ${cur ? "" : "text-slate-400"}`}>{cur?.name || "Select a voice"}</span>
                    {cur && <span className="truncate text-xs text-slate-400">{cur.language} · {cur.model}</span>}
                </span>
                <span className="shrink-0 text-xs font-semibold text-[var(--color-primary)]">Change</span>
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4" onMouseDown={close}>
                    <div role="dialog" aria-label="Choose a voice" onMouseDown={(e) => e.stopPropagation()}
                        className="flex max-h-[80vh] w-full max-w-lg flex-col overflow-hidden rounded-2xl bg-white shadow-2xl">
                        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                            <h3 className="text-base font-bold text-slate-900">Choose a voice</h3>
                            <button type="button" aria-label="Close" onClick={close} className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"><X size={18} /></button>
                        </div>
                        <div className="flex items-center gap-2 border-b border-slate-100 px-5 py-3">
                            <Search size={15} className="shrink-0 text-slate-400" />
                            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name, language or model"
                                className="w-full bg-transparent text-sm focus:outline-none placeholder:text-slate-400" />
                        </div>
                        <ul className="flex-1 space-y-1.5 overflow-y-auto p-3">
                            {!shown.length && <li className="py-10 text-center text-xs text-slate-400">No voice found</li>}
                            {shown.map((v) => {
                                const sel = v.id === pending
                                const sample = sampleOf(v)
                                return (
                                    <li key={v.id} onClick={() => setPending(v.id)} onDoubleClick={() => { onChange(v.id); close() }}
                                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-3 py-2.5 transition ${sel ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]" : "border-slate-200 hover:border-slate-300"}`}>
                                        {sample ? (
                                            <button type="button" aria-label={playing === v.id ? "Pause sample" : "Play sample"} onClick={(e) => { e.stopPropagation(); play(v) }}
                                                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary)] text-white cursor-pointer">
                                                {playing === v.id ? <Pause size={15} /> : <Play size={15} className="ml-0.5" />}
                                            </button>
                                        ) : (
                                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-sm font-bold text-slate-500">{v.name.charAt(0)}</span>
                                        )}
                                        <span className="min-w-0 flex-1">
                                            <span className="block truncate text-sm font-semibold text-slate-900">{v.name}</span>
                                            <span className="mt-0.5 flex gap-1.5">
                                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium uppercase text-slate-600">{v.language}</span>
                                                <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[11px] font-medium uppercase text-slate-600">{v.model}</span>
                                            </span>
                                        </span>
                                        {sel && <Check size={17} className="shrink-0 text-[var(--color-primary)]" />}
                                    </li>
                                )
                            })}
                        </ul>
                        <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">
                            <button type="button" onClick={close} className="rounded-xl px-4 py-2.5 text-sm font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer">Cancel</button>
                            <button type="button" disabled={!pending} className={primary} onClick={() => { onChange(pending); close() }}>Use this voice</button>
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}

const Field = ({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) => (
    <div className="block">
        <span className="mb-1.5 block text-[13px] font-semibold text-slate-700">{label}</span>
        {children}
        {hint && <span className="mt-1.5 block text-xs text-slate-500">{hint}</span>}
    </div>
)

const Section = ({ icon: Icon, title, sub, children }: { icon: React.ElementType; title: string; sub: string; children: React.ReactNode }) => (
    <section className="grid gap-4 border-b border-slate-100 p-6 last:border-0 2xl:grid-cols-[200px_minmax(0,1fr)] 2xl:gap-8">
        <div>
            <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><Icon size={16} className="text-[var(--color-primary)]" />{title}</h2>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">{sub}</p>
        </div>
        <div className="space-y-4">{children}</div>
    </section>
)

const Action = ({ icon: Icon, tone, title, sub, on, onChange, children }: {
    icon: React.ElementType; tone: string; title: string; sub: string
    on: boolean; onChange: (v: boolean) => void; children: React.ReactNode
}) => (
    <div className={`rounded-2xl border transition ${on ? "border-[var(--color-primary)] shadow-sm" : "border-slate-200 hover:border-slate-300"}`}>
        <button type="button" role="switch" aria-checked={on} onClick={() => onChange(!on)} className="flex w-full items-center gap-3 p-4 text-left cursor-pointer">
            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></span>
            <span className="flex-1">
                <span className="block text-sm font-semibold text-slate-900">{title}</span>
                <span className="block text-xs text-slate-500">{sub}</span>
            </span>
            <span className={`flex h-6 w-11 shrink-0 rounded-full p-0.5 transition-colors ${on ? "bg-[var(--color-primary)]" : "bg-slate-200"}`}>
                <span className={`h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
            </span>
        </button>
        {on && <div className="space-y-4 border-t border-slate-100 p-4">{children}</div>}
    </div>
)

const Timer = () => {
    const [s, setS] = useState(0)
    useEffect(() => { const t = setInterval(() => setS((v) => v + 1), 1000); return () => clearInterval(t) }, [])
    return <span className="tabular-nums">{String(Math.floor(s / 60)).padStart(2, "0")}:{String(s % 60).padStart(2, "0")}</span>
}

const Transcript = ({ turns }: { turns: OutreachTranscriptTurn[] }) => {
    const box = useRef<HTMLDivElement>(null)
    useEffect(() => { if (box.current) box.current.scrollTop = box.current.scrollHeight }, [turns.length])
    return (
        <div ref={box} className="h-64 space-y-2.5 overflow-y-auto bg-slate-50 p-4">
            {!turns.length && <p className="pt-24 text-center text-xs text-slate-400">Start a call to see the conversation here</p>}
            {turns.map((t, i) => (
                <p key={i} className={`w-fit max-w-[85%] rounded-2xl px-3.5 py-2 text-[13px] leading-relaxed ${t.role === "assistant" ? "rounded-bl-md border border-slate-200 bg-white" : "ml-auto rounded-br-md bg-[var(--color-primary)] text-white"}`}>{t.text}</p>
            ))}
        </div>
    )
}

export default function CallingAgentEditor({ agentId }: { agentId?: string }) {
    const [id, setId] = useState(agentId)
    const [form, setForm] = useState<Form>(EMPTY)
    const [saved, setSaved] = useState("")
    const [voices, setVoices] = useState<OutreachVoice[]>([])
    const [loading, setLoading] = useState(true)
    const [missing, setMissing] = useState(false)
    const [saving, setSaving] = useState(false)

    // Test call
    const [mode, setMode] = useState<"AI" | "WEB_TEST">("AI")
    const [code, setCode] = useState<string>(DEFAULT_COUNTRY_CODE)
    const [phone, setPhone] = useState("")
    const [starting, setStarting] = useState(false)
    const [live, setLive] = useState(false)
    const [recording, setRecording] = useState(false)
    const [turns, setTurns] = useState<OutreachTranscriptTurn[]>([])
    const [text, setText] = useState("")
    const [phoneCall, setPhoneCall] = useState<OutreachCallLog | null>(null)

    const ws = useRef<WebSocket | null>(null)
    const recorder = useRef<MediaRecorder | null>(null)
    const audio = useRef<HTMLAudioElement | null>(null)
    const queue = useRef<string[]>([])
    const alive = useRef(true)

    const dirty = JSON.stringify(form) !== saved
    const set = (patch: Partial<Form>) => setForm((f) => ({ ...f, ...patch }))

    const stop = () => {
        if (recorder.current?.state === "recording") recorder.current.stop()
        if (ws.current?.readyState === WebSocket.OPEN) ws.current.send(JSON.stringify({ event: "stop" }))
        ws.current?.close()
        ws.current = null
        queue.current = []
        audio.current?.pause()
        audio.current = null
        setLive(false)
        setRecording(false)
    }

    useEffect(() => {
        alive.current = true
        Promise.all([getOutreachAgents(), getOutreachVoices()]).then(([a, v]) => {
            if (!alive.current) return
            const list = sortVoices(v.data || [])
            setVoices(list)
            const agent = agentId ? a.data?.find((x) => String(x.id) === agentId) : null
            if (agentId && !agent) setMissing(true)
            const dflt = defaultVoiceId(list)
            const next = agent ? { ...fromAgent(agent), ...(list.some((x) => x.id === agent.ttsVoiceId) ? {} : { ttsVoiceId: dflt }) } : { ...EMPTY, ttsVoiceId: dflt }
            setForm(next)
            setSaved(JSON.stringify(next))
            setLoading(false)
        })
        return () => { alive.current = false; stop() }
    }, [agentId])

    // Phone calls have no socket here, so poll the call log
    useEffect(() => {
        if (!phoneCall || ["COMPLETED", "FAILED", "NO_ANSWER"].includes(phoneCall.status)) return
        const t = setTimeout(async () => {
            const res = await getOutreachCalls({ limit: 20 })
            const found = res.data?.find((c) => c.id === phoneCall.id)
            if (alive.current) setPhoneCall({ ...(found || phoneCall) })
        }, 4000)
        return () => clearTimeout(t)
    }, [phoneCall])

    // Saves if needed and returns the agent id
    const save = async (): Promise<string | null> => {
        if (id && !dirty) return id
        const payload = toPayload(form)
        if (typeof payload === "string") { toast.error(payload); return null }
        setSaving(true)
        const res: any = id ? await updateOutreachAgent(id, payload) : await createOutreachAgent(payload)
        setSaving(false)
        const newId = id || res.data?.id
        if (!res.success || !newId) { toast.error(res.message || "Could not save agent"); return null }
        setSaved(JSON.stringify(form))
        setId(newId)
        // change the URL without remounting, so a test call can continue
        if (!id) window.history.replaceState(null, "", `${LIST}/edit/${newId}`)
        toast.success("Agent saved")
        return newId
    }

    const playNext = () => {
        const src = queue.current.shift()
        if (!src) { audio.current = null; return }
        const a = new Audio(src)
        audio.current = a
        a.onended = playNext
        a.play().catch(playNext)
    }

    const connect = (url: string) => {
        const socket = new WebSocket(url)
        ws.current = socket
        socket.onopen = () => setLive(true)
        socket.onclose = () => { if (ws.current === socket) { setLive(false); setRecording(false) } }
        socket.onerror = () => toast.error("Voice connection failed")
        socket.onmessage = (e) => {
            try {
                const m = JSON.parse(e.data)
                if ((m.event === "assistant_text" || m.event === "user_transcript") && m.text) {
                    const role = m.event === "assistant_text" ? "assistant" : "user"
                    setTurns((t) => [...t, { role, text: m.text, ts: new Date().toISOString() }])
                }
                if (m.event === "audio" && m.data) {
                    queue.current.push(`data:${m.mimeType || "audio/wav"};base64,${m.data}`)
                    if (!audio.current) playNext()
                }
                if (m.event === "error") toast.error(m.message || "Call session error")
            } catch (err) { console.error(err) }
        }
    }

    const startTest = async () => {
        const digits = phone.replace(/\D/g, "")
        const full = `+${code.replace(/\D/g, "")}${digits}`
        if (mode === "AI" && (digits.length < 6 || full.length > 16)) return toast.error("Enter a valid phone number")
        stop()
        setTurns([])
        setPhoneCall(null)
        setStarting(true)
        const agent = await save()
        if (agent) {
            // No customerId: this is a test call
            const res = await startOutreachCall({
                agentId: agent, mode, recipientName: "Test call",
                recipientPhone: digits ? full : "",
            } as Parameters<typeof startOutreachCall>[0])
            if (!res.success || !res.data) toast.error(res.message || "Failed to start call")
            else if (!alive.current) return
            else if (res.data.wsUrl) connect(res.data.wsUrl)
            else setPhoneCall(res.data.data)
        }
        setStarting(false)
    }

    const send = () => {
        const t = text.trim()
        if (!t || ws.current?.readyState !== WebSocket.OPEN) return
        ws.current.send(JSON.stringify({ event: "user_text", text: t }))
        setTurns((x) => [...x, { role: "user", text: t, ts: new Date().toISOString() }])
        setText("")
    }

    const toggleMic = async () => {
        if (recording) { recorder.current?.stop(); setRecording(false); return }
        try {
            const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const rec = new MediaRecorder(stream, { mimeType: "audio/webm" })
            const chunks: Blob[] = []
            rec.ondataavailable = (e) => chunks.push(e.data)
            rec.onstop = () => {
                stream.getTracks().forEach((t) => t.stop())
                const reader = new FileReader()
                reader.onload = () => {
                    if (ws.current?.readyState !== WebSocket.OPEN) return
                    ws.current.send(JSON.stringify({
                        event: "user_audio", filename: "speech.webm", mimeType: "audio/webm",
                        data: String(reader.result).split(",")[1],
                    }))
                }
                reader.readAsDataURL(new Blob(chunks, { type: "audio/webm" }))
            }
            recorder.current = rec
            rec.start()
            setRecording(true)
        } catch { toast.error("Microphone permission denied or unavailable") }
    }

    if (loading) return <div className="flex justify-center py-24"><Loader2 className="animate-spin" /></div>
    if (missing) return <p className="p-8 text-sm">Agent not found. <Link className="underline" href={LIST}>Back to agents</Link></p>

    const status = live ? "On call" : starting ? "Connecting" : phoneCall ? phoneCall.status.replace("_", " ").toLowerCase() : "Ready to test"
    const seg = (on: boolean) => `flex-1 rounded-lg py-2 text-xs font-semibold transition cursor-pointer ${on ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-800"}`


    const changeLanguage = (language: string) => {
        const wantEn = language === "en"
        const isEn = (v: OutreachVoice) => v.language.toLowerCase().startsWith("en")
        const cur = voices.find((v) => v.id === form.ttsVoiceId)
        let ttsVoiceId = form.ttsVoiceId
        if (!cur || isEn(cur) !== wantEn) {
            const sibling = cur && voices.find((v) => v.name === cur.name && isEn(v) === wantEn)
            const any = voices.find((v) => isEn(v) === wantEn)
            ttsVoiceId = (sibling || any)?.id || ttsVoiceId
        }
        set({ language, ttsVoiceId })
    }

    return (
        <div className="min-h-screen bg-white text-slate-900 rounded-2xl overflow-hidden">
            <Toaster position="top-right" />
            <header className="sticky top-0 z-20 flex items-center justify-between gap-3 border-b border-slate-200 bg-white/95 px-4 py-3 backdrop-blur sm:px-6">
                <div className="flex min-w-0 items-center gap-3">
                    <Link href={LIST} aria-label="Back to agents" className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                        onClick={(e: React.MouseEvent<HTMLAnchorElement>) => { if (dirty && !window.confirm("Discard unsaved changes?")) e.preventDefault() }}>
                        <ArrowLeft size={18} />
                    </Link>
                    <img src="/taskbot.png" alt="" className="h-10 w-10 rounded-xl bg-[var(--color-primary-lighter)] object-contain p-1.5" />
                    <div className="min-w-0">
                        <h1 className="truncate text-base font-bold">{form.name || "New voice agent"}</h1>
                        <p className={`text-xs ${dirty ? "text-amber-600" : "text-slate-500"}`}>{dirty ? "Unsaved changes" : "All changes saved"}</p>
                    </div>
                </div>
                <button className={primary} disabled={saving || !dirty} onClick={save}>
                    {saving && <Loader2 size={15} className="animate-spin" />}
                    {id ? "Save changes" : "Create agent"}
                </button>
            </header>

            <main className="mx-auto grid max-w-7xl items-start gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_380px]">
                <div className="rounded-2xl border border-slate-200 bg-white shadow-sm">
                    <Section icon={User} title="Identity" sub="Who is calling and how they sound.">
                        <Field label="Agent name">
                            <input className={input} value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Priya, real estate advisor" />
                        </Field>
                        <div className="grid gap-4 sm:grid-cols-2">
                            <Field label="Language">
                                <Combo searchable={false} value={form.language} onChange={changeLanguage} options={[
                                    { value: "hinglish", label: "Hinglish", hint: "natural conversational" },
                                    { value: "en", label: "English" },
                                ]} />
                            </Field>
                            <Field label="Voice">
                                <VoicePicker value={form.ttsVoiceId} voices={voices} onChange={(ttsVoiceId) => set({ ttsVoiceId })} />
                            </Field>
                        </div>
                        <p className="text-xs text-slate-500">Conversation model: Sarvam 105B Conversations</p>
                    </Section>

                    <Section icon={MessageSquare} title="Conversation" sub="The first line and the rules the agent follows.">
                        {/*  <Field label="Opening greeting" hint="Spoken as soon as the call connects.">
                           <input className={input} value={form.greetingMessage} onChange={(e) => set({ greetingMessage: e.target.value })} placeholder={form.language === "en" ? "Hello! This is Priya calling about your property enquiry..." : "Namaste! Main Priya bol rahi hoon..."} />
                        </Field> */}
                        <GreetingField value={form.greetingMessage} language={form.language} leadFields={form.leadFields} inputClass={input}
                            onChange={(greetingMessage, leadFields) => set({ greetingMessage, leadFields: cleanLeadFields(leadFields) })} />
                        <Field label="System prompt" hint={`${form.systemPrompt.length} characters. Ask for 1–2 sentence replies for natural pacing.`}>
                            <textarea rows={12} className={`${input} resize-y leading-relaxed`} value={form.systemPrompt} onChange={(e) => set({ systemPrompt: e.target.value })} placeholder="You are Priya, a polite real estate advisor. Ask about budget and preferred locality..." />
                        </Field>
                    </Section>
                    <LeadFieldsSection value={form.leadFields} onChange={(leadFields) => set({ leadFields })} />

                    <Section icon={Settings2} title="Call actions" sub="Optional. Decide when a call ends or moves to your team.">
                        <Action icon={PhoneOff} tone="bg-amber-50 text-amber-600" title="End call" sub="Agent says goodbye, then hangs up" on={form.endOn} onChange={(endOn) => set({ endOn })}>
                            <Field label="When should the call end?">
                                <textarea rows={2} className={input} value={form.endWhen} onChange={(e) => set({ endWhen: e.target.value })} placeholder="The customer is not interested or the booking is confirmed" />
                            </Field>
                            <Field label="Maximum duration in seconds" hint="Optional hard limit, at least 10.">
                                <input type="number" min={10} className={`${input} !w-40`} value={form.maxSec} onChange={(e) => set({ maxSec: e.target.value })} placeholder="300" />
                            </Field>
                        </Action>
                        <Action icon={PhoneForwarded} tone="bg-emerald-50 text-emerald-600" title="Transfer to a human" sub="Connect the caller to a team member" on={form.trfOn} onChange={(trfOn) => set({ trfOn })}>
                            <div className="grid gap-4 sm:grid-cols-2">
                                <Field label="Transfer to number" hint="Include the country code.">
                                    <input type="tel" className={input} value={form.trfNumber} onChange={(e) => set({ trfNumber: e.target.value })} placeholder="+919876543210" />
                                </Field>
                                <Field label="Auto-transfer after (sec)" hint="Optional, at least 5.">
                                    <input type="number" min={5} className={input} value={form.trfSec} onChange={(e) => set({ trfSec: e.target.value })} />
                                </Field>
                            </div>
                            <Field label="When should the agent transfer?">
                                <textarea rows={2} className={input} value={form.trfWhen} onChange={(e) => set({ trfWhen: e.target.value })} placeholder="The customer asks for a human or wants to negotiate" />
                            </Field>
                        </Action>
                    </Section>
                </div>

                <aside className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-md lg:sticky lg:top-20">
                    <div className="flex flex-col items-center bg-slate-200 px-5 py-6 ">
                        <div className="relative mb-3">
                            {live && <span className="absolute inset-0 rounded-full bg-emerald-400/50 motion-safe:animate-ping" />}
                            <img src="/taskbot.png" alt="" className="relative h-16 w-16 rounded-full bg-white object-contain p-3" />
                        </div>
                        <p className="max-w-full truncate text-sm font-semibold">{form.name || "Your agent"}</p>
                        <p aria-live="polite" className="mt-0.5 text-xs capitalize text-slate-500">{status} {live && <Timer />}</p>
                    </div>

                    <div className="space-y-3 p-4">
                        <div className="flex gap-1 rounded-xl bg-slate-100 p-1">
                            <button disabled={live || starting} className={seg(mode === "AI")} onClick={() => setMode("AI")}>Phone call</button>
                            <button disabled={live || starting} className={seg(mode === "WEB_TEST")} onClick={() => setMode("WEB_TEST")}>Talk in browser</button>
                        </div>
                        {mode === "AI" && <div className="flex gap-2">
                            <select aria-label="Country code" className={`${input} !w-28`} value={code} onChange={(e) => setCode(e.target.value)}>
                                {COUNTRY_CODES.map((c) => <option key={c.iso2} value={c.code}>{c.iso2} +{c.code}</option>)}
                            </select>
                            <input aria-label="To number" type="tel" className={input} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Number to call" />
                        </div>}
                        {live ? (
                            <button className={`${primary} w-full !bg-red-600`} onClick={stop}><PhoneOff size={16} /> End call</button>
                        ) : (
                            <button className={`${primary} w-full !bg-emerald-600`} disabled={starting || saving} onClick={startTest}>
                                {starting ? <Loader2 size={16} className="animate-spin" /> : <Phone size={16} />}
                                {dirty ? "Save and test" : "Start test call"}
                            </button>
                        )}
                    </div>

                    <div className="border-t border-slate-100"><Transcript turns={phoneCall?.transcript?.length ? phoneCall.transcript : turns} /></div>

                    {live && <div className="flex gap-2 border-t border-slate-100 p-3">
                        <button className={`${primary} ${recording ? "!bg-red-600" : ""}`} onClick={toggleMic} aria-label={recording ? "Send voice" : "Speak"}>
                            {recording ? <Square size={15} /> : <Mic size={15} />}
                        </button>
                        <input className={input} value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="Type a reply" />
                        <button className={primary} onClick={send} aria-label="Send"><Send size={15} /></button>
                    </div>}
                </aside>
            </main>
        </div>
    )
}