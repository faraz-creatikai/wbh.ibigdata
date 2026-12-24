"use client"

import React, { useEffect, useRef, useState } from "react"
import Link from "next/link"
import toast, { Toaster } from "react-hot-toast"
import { AlertTriangle, BarChart3, Coins, ExternalLink, History, IndianRupee, Loader2, Phone, PhoneCall, PhoneMissed, RefreshCcw, Wallet, X } from "lucide-react"
import { getOutreachUsage, saveOutreachBalance } from "@/store/outreachcalling/outreachcalling"
import {
    OutreachBalanceProvider, OutreachToolKey, OutreachUsageReport, OutreachUsageTool,
} from "@/store/outreachcalling/outreachcalling.interface"
import DateRangeDropdown from "@/app/component/datafields/DateRangeDropdown"
import ApiKeysCard from "./ApiKeysCard"
import ApiKeysButton from "./ApiKeysDialog"
import { useAuth } from "@/context/AuthContext"

const istDate = (offset = 0) => new Date(Date.now() + 330 * 60000 + offset * 86400000).toISOString().slice(0, 10)
const num = (n: number) => n.toLocaleString("en-IN", { maximumFractionDigits: 1 })
const money = (n: number, currency = "INR") =>
    new Intl.NumberFormat("en-IN", { style: "currency", currency, maximumFractionDigits: 2 }).format(n)
const when = (iso?: string) =>
    iso ? new Date(iso).toLocaleString("en-IN", { timeZone: "Asia/Kolkata", dateStyle: "medium", timeStyle: "short" }) : ""

const PRESETS = [
    { id: "today", label: "Today", days: 1 }, { id: "7d", label: "Last 7 days", days: 7 },
    { id: "30d", label: "Last 30 days", days: 30 }, { id: "90d", label: "Last 90 days", days: 90 },
]
const COLORS: Record<OutreachToolKey, string> = { llm: "#6366f1", tts: "#10b981", stt: "#f59e0b", telephony: "#0ea5e9" }
const NAMES: Record<OutreachToolKey, string> = { llm: "AI model", tts: "Voice", stt: "Speech-to-text", telephony: "Telephony" }
const KEYS = Object.keys(COLORS) as OutreachToolKey[]
const ACCOUNTS = [
    { id: "sarvam", name: "Sarvam", covers: "AI model and speech-to-text", tone: "bg-indigo-50 text-indigo-600" },
    { id: "bakbak", name: "Bakbak", covers: "Voice", tone: "bg-emerald-50 text-emerald-600" },
    { id: "plivo", name: "Plivo", covers: "Phone calls", tone: "bg-sky-50 text-sky-600" },
] as const
type AccountId = (typeof ACCOUNTS)[number]["id"]

const usageText = ({ key, usage: u, costInr }: OutreachUsageTool) => {
    if (key !== "telephony" && costInr > 0 && !Object.values(u).some(Boolean)) return "Quantity not recorded"
    if (key === "tts") return `${num(u.characters || 0)} characters`
    if (key === "stt") return `${num(u.audioMinutes || 0)} minutes of audio`
    if (key === "llm") return `${num(u.inputTokens || 0)} input and ${num(u.outputTokens || 0)} output tokens`
    const missing = u.callsWithoutCost ? `, ${num(u.callsWithoutCost)} calls not included (no charge recorded)` : ""
    return `${num(u.billedCalls || 0)} billed calls${missing}`
}

const card = "rounded-2xl border border-slate-200 bg-white p-5"
const outline = "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50"
const primary = "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-50"

const Kpi = ({ label, value, sub, icon: Icon, tone }: { label: string; value: string; sub: string; icon: React.ElementType; tone: string }) => (
    <div className="flex min-w-0 items-start gap-3 rounded-xl border border-slate-200 bg-white px-3 py-3 sm:px-4">
        <span className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></span>
        <div className="min-w-0">
            <p className="text-xs font-medium text-slate-500">{label}</p>
            <p className="mt-0.5 truncate text-xl font-extrabold leading-tight text-slate-900">{value}</p>
            <p className="mt-0.5 truncate text-[11px] font-medium text-slate-400">{sub}</p>
        </div>
    </div>
)

export default function OutreachUsagePage() {
    const [report, setReport] = useState<OutreachUsageReport | null>(null)
    const [error, setError] = useState("")
    const [loading, setLoading] = useState(true)
    const [preset, setPreset] = useState("30d")
    const [startDate, setStartDate] = useState(istDate(-29))
    const [endDate, setEndDate] = useState(istDate(0))
    const [tick, setTick] = useState(0)
    const [dialog, setDialog] = useState<AccountId | null>(null)
    const [amount, setAmount] = useState("")
    const [saving, setSaving] = useState(false)
      const { admin, isLoading } = useAuth();
    const reqId = useRef(0)

    useEffect(() => {
        const id = ++reqId.current
        setLoading(true)
        getOutreachUsage({ startDate, endDate }).then((res) => {
            if (id !== reqId.current) return
            setReport(res.data || null)
            setError(res.success ? "" : res.message || "Could not load usage")
            setLoading(false)
        })
    }, [startDate, endDate, tick])

    useEffect(() => {
        if (!dialog) return
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && !saving && setDialog(null)
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [dialog, saving])

    const value = Number(amount)
    const validAmount = amount.trim() !== "" && Number.isFinite(value) && value >= 0

    const save = async (provider: OutreachBalanceProvider) => {
        if (!validAmount || saving) return
        setSaving(true)
        const res = await saveOutreachBalance({ provider, balanceInr: value })
        setSaving(false)
        if (!res.success) return toast.error(res.message || "Could not save the balance")
        toast.success("Balance saved")
        setDialog(null)
        setTick((t) => t + 1)
    }

    const dayTotal = (d: Record<OutreachToolKey, number>) => d.llm + d.tts + d.stt + d.telephony
    const maxDay = Math.max(0, ...(report?.daily || []).map(dayTotal))
    const missing = report?.tools.find((t) => t.key === "telephony")?.usage.callsWithoutCost || 0
    const active = ACCOUNTS.find((a) => a.id === dialog)

    return (
        <div className="min-h-full bg-white rounded-xl overflow-hidden">
            <Toaster position="top-right" />

            <div className="w-full border-b border-slate-200 bg-white px-4 py-5 sm:px-6">
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div className="flex items-center gap-3.5">
                        <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                            <img src="/taskbot.png" alt="" className="h-full w-full object-contain" />
                        </div>
                        <div>
                            <div className="flex items-center gap-2.5">
                                <h1 className="text-xl font-semibold tracking-tight text-slate-900">Usage and Credits</h1>
                                {report && <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">{num(report.calls.total)} Sessions</span>}
                            </div>
                            <p className="mt-0.5 text-sm text-slate-500">Track what each service costs and how much credit is left</p>
                        </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5">
                        {admin?.role === "administrator" && <ApiKeysButton onChange={() => setTick((t) => t + 1)} />}
                      
                        <button type="button" className={outline} disabled={loading} onClick={() => setTick((t) => t + 1)}>
                            <RefreshCcw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} /> Refresh
                        </button>
                        <Link href="/outreach/calling/logs" className={outline}><History className="h-4 w-4" /> Call logs</Link>
                        <Link href="/outreach/calling" className={primary}><Phone className="h-4 w-4" /> Open Dialer</Link>
                    </div>
                </div>
                <div className="mt-4 flex items-center gap-2">
                    <div className="flex min-w-0 items-center gap-1.5 overflow-x-auto px-0.5 py-0.5">
                        {PRESETS.map((p) => (
                            <button key={p.id} onClick={() => { setPreset(p.id); setStartDate(istDate(1 - p.days)); setEndDate(istDate(0)) }}
                                className={`cursor-pointer whitespace-nowrap rounded-full border px-3 py-1.5 text-xs font-bold transition-colors ${preset === p.id ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-white" : "border-slate-200 bg-white text-slate-500 hover:bg-slate-50"}`}>
                                {p.label}
                            </button>
                        ))}
                    </div>
                    <DateRangeDropdown active={preset === "custom"} start={startDate} end={endDate} maxDate={istDate(0)}
                        onApply={(s: string, e: string) => { setPreset("custom"); setStartDate(s); setEndDate(e) }} />
                </div>
            </div>

            <div className="w-full space-y-5 px-4 py-6 sm:px-6">
                {error && (
                    <p role="alert" className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
                        <AlertTriangle size={16} /> {error === "Unauthorized" ? "Only admins can see usage and credits." : error}
                    </p>
                )}
                {loading && !report && <div className="h-64 animate-pulse rounded-2xl border border-slate-200 bg-white" />}

             

                {report && (
                    <>
                        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
                            <Kpi label="Total spent" value={money(report.totalCostInr)} sub="In the selected dates" icon={IndianRupee} tone="bg-amber-50 text-amber-600" />
                            <Kpi label="Total calls" value={num(report.calls.total)} sub="All dial attempts" icon={PhoneCall} tone="bg-indigo-50 text-indigo-600" />
                            <Kpi label="Cost per call" value={money(report.calls.total ? report.totalCostInr / report.calls.total : 0)} sub="Total spent ÷ calls" icon={Coins} tone="bg-violet-50 text-violet-600" />
                            <Kpi label="Missing phone charges" value={num(missing)} sub="Not included in total" icon={PhoneMissed} tone="bg-red-50 text-red-600" />
                        </div>

                        <div className="grid gap-4 md:grid-cols-3">
                            {ACCOUNTS.map(({ id, name, covers, tone }) => {
                                const a = report.accounts[id]
                                return (
                                    <div key={id} className={`${card} flex flex-col gap-3`}>
                                        <div className="flex items-center gap-3">
                                            <span className={`flex h-10 w-10 items-center justify-center rounded-xl ${tone}`}><Wallet size={18} /></span>
                                            <div>
                                                <h2 className="text-sm font-bold text-slate-900">{name}</h2>
                                                <p className="text-xs text-slate-500">{covers}</p>
                                            </div>
                                        </div>
                                        <p className={`text-3xl font-extrabold ${a.remaining === null ? "text-slate-300" : a.remaining <= 0 ? "text-red-600" : "text-slate-900"}`}>
                                            {a.remaining === null ? "Not set" : money(a.remaining, a.currency)}
                                        </p>
                                        <p className="text-[11px] font-medium text-slate-500">
                                           {a.source === "provider_api" && `About ${money(a.remainingInrApprox || 0)}. Live from Plivo, ${when(a.asOf)}`}
                                            {a.source === "calculated" && `Estimate: ${money(a.startingBalance || 0)} saved ${when(a.recordedAt)}, ${money(a.spentSinceRecorded || 0)} used since`}
                                            {a.source === "unavailable" && a.error}
                                        </p>
                                        {id === "sarvam" && (
                                            <div className="space-y-1 rounded-xl bg-slate-50 p-3 text-xs text-slate-700">
                                                {report.tools.filter((t) => t.key === "stt" || t.key === "llm").map((t) => (
                                                    <p key={t.key} className="flex justify-between gap-3"><span>{NAMES[t.key]} spend</span><span className="font-bold">{money(t.costInr)}</span></p>
                                                ))}
                                            </div>
                                        )}
                                        <button type="button" className={`${outline} mt-auto`} onClick={() => { setAmount(""); setDialog(id) }}>
                                            {id === "plivo" ? "Add credits" : "Add or update credit"}
                                        </button>
                                    </div>
                                )
                            })}
                        </div>

                        <div className={card}>
                            <h2 className="mb-3 text-sm font-bold text-slate-900">Spend by service</h2>
                            <div className="space-y-4">
                                {report.tools.map((t) => {
                                    const share = report.totalCostInr ? (t.costInr / report.totalCostInr) * 100 : 0
                                    return (
                                        <div key={t.key}>
                                            <div className="flex justify-between gap-3 text-sm">
                                                <span className="font-medium text-slate-800">{t.label}</span>
                                                <span className="font-bold text-slate-900">{money(t.costInr)}</span>
                                            </div>
                                            <div className="my-1 h-2 overflow-hidden rounded-full bg-slate-100">
                                                <div className="h-full rounded-full" style={{ width: `${share}%`, background: COLORS[t.key] }} />
                                            </div>
                                            <p className="text-[11px] text-slate-500">{Math.round(share)}% of spend. {usageText(t)}</p>
                                        </div>
                                    )
                                })}
                            </div>
                        </div>

                        <div className={card}>
                            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                                <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900"><BarChart3 size={15} /> Daily spend</h2>
                                <div className="flex flex-wrap gap-3 text-xs text-slate-500">
                                    {KEYS.map((k) => <span key={k} className="flex items-center gap-1.5"><i className="h-2.5 w-2.5 rounded-sm" style={{ background: COLORS[k] }} />{NAMES[k]}</span>)}
                                </div>
                            </div>
                            {maxDay === 0 ? (
                                <p className="py-10 text-center text-sm text-slate-500">No spend in these dates. Choose a longer range.</p>
                            ) : (
                                <div className="flex h-48 items-end gap-1">
                                    {report.daily.map((d) => (
                                        <div key={d.date} className="flex h-full max-w-10 flex-1 flex-col-reverse transition-opacity hover:opacity-70"
                                            title={`${d.date}\n${d.calls} calls, ${money(dayTotal(d))}\n${KEYS.map((k) => `${NAMES[k]}: ${money(d[k])}`).join("\n")}`}>
                                            {KEYS.map((k) => <div key={k} className="last:rounded-t-md" style={{ height: `${(d[k] / maxDay) * 100}%`, background: COLORS[k] }} />)}
                                        </div>
                                    ))}
                                </div>
                            )}
                            <p className="mt-2 flex justify-between text-xs text-slate-400"><span>{report.period.startDate}</span><span>{report.period.endDate}</span></p>
                        </div>
                    </>
                )}
            </div>

            {report && active && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]" onClick={() => !saving && setDialog(null)}>
                    <div role="dialog" aria-modal="true" aria-labelledby="credit-title" className="max-h-[92vh] w-full max-w-md overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                            <div>
                                <h3 id="credit-title" className="text-base font-bold text-slate-900">{active.name} credit</h3>
                                <p className="text-xs text-slate-500">{active.covers}</p>
                            </div>
                            <button type="button" aria-label="Close" disabled={saving} onClick={() => setDialog(null)} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
                        </div>
                        <div className="space-y-5 p-6">
                            <div>
                                <p className="mb-2 text-sm font-semibold text-slate-800">{active.id === "plivo" ? "Add credits on Plivo" : "1. Add credits on the provider site"}</p>
                                <a href={report.accounts[active.id].topUpUrl} target="_blank" rel="noopener noreferrer" className={`${outline} w-full`}>
                                    Open {active.name} dashboard <ExternalLink size={14} />
                                </a>
                                {active.id === "plivo" && <p className="mt-2 text-xs text-slate-500">The balance here updates by itself. Press Refresh after about a minute.</p>}
                            </div>
                            {active.id !== "plivo" && (
                                <form onSubmit={(e) => { e.preventDefault(); save(active.id as OutreachBalanceProvider) }} className="space-y-3">
                                    <label className="block text-sm font-semibold text-slate-800">
                                        2. Enter the balance shown there now
                                        <span className="mt-2 flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[var(--color-primary)] focus-within:ring-4 focus-within:ring-[var(--color-primary-lighter)]">
                                            <span className="text-slate-400">₹</span>
                                            <input type="number" min="0" step="any" autoFocus value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00"
                                                className="w-full bg-transparent px-2 py-2.5 text-lg font-bold !border-0 !outline-none !ring-0 !shadow-none [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none" />
                                        </span>
                                    </label>
                                    <p className="text-xs text-slate-500">Enter the total balance, not the amount you just added.</p>
                                    <div className="flex justify-end gap-2 pt-1">
                                        <button type="button" className={outline} disabled={saving} onClick={() => setDialog(null)}>Cancel</button>
                                        <button type="submit" className={primary} disabled={!validAmount || saving}>
                                            {saving && <Loader2 size={14} className="animate-spin" />} {saving ? "Saving" : "Save balance"}
                                        </button>
                                    </div>
                                </form>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}