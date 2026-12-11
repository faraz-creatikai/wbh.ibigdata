"use client"

import React, { useEffect, useRef, useState } from "react"
import { AlertTriangle, Check, ChevronDown, Loader2, Minus, Plus, Search, X } from "lucide-react"
import type { WebhookTemplate } from "@/store/outreachcalling/outreachcalling.interface"

export const card = "rounded-2xl border border-slate-200 bg-white shadow-sm"

export const Toggle = ({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) => (
    <button
        type="button" role="switch" aria-checked={on} aria-label={label} disabled={disabled}
        onClick={(e) => { e.stopPropagation(); onChange(!on) }}
        className={`relative h-6 w-11 shrink-0 cursor-pointer rounded-full transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-50 ${on ? "bg-[var(--color-primary)]" : "bg-slate-300"}`}
    >
        <span className={`absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${on ? "translate-x-5" : ""}`} />
    </button>
)

export const Stepper = ({ value, onChange, min, max, step, unit }: { value: number; onChange: (v: number) => void; min: number; max: number; step: number; unit: string }) => {
    const clamp = (v: number) => Math.min(max, Math.max(min, v))
    const btn = "flex h-10 w-10 cursor-pointer items-center justify-center text-slate-500 hover:bg-slate-50 disabled:cursor-default disabled:opacity-30"
    return (
        <div className="inline-flex items-center rounded-xl border border-slate-200 bg-white shadow-sm">
            <button type="button" aria-label="Decrease" disabled={value <= min} onClick={() => onChange(clamp(value - step))} className={`${btn} rounded-l-xl`}><Minus size={15} /></button>
            <div className="min-w-[92px] px-2 text-center">
                <span className="text-base font-extrabold tabular-nums text-slate-900">{value}</span>
                <span className="ml-1 text-xs font-semibold text-slate-400">{unit}</span>
            </div>
            <button type="button" aria-label="Increase" disabled={value >= max} onClick={() => onChange(clamp(value + step))} className={`${btn} rounded-r-xl`}><Plus size={15} /></button>
        </div>
    )
}

export const Pill = ({ children, tone = "bg-slate-100 text-slate-600" }: { children: React.ReactNode; tone?: string }) => (
    <span className={`inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[11px] font-bold ${tone}`}>{children}</span>
)

export const Btn = ({ children, onClick, tone = "ghost", disabled, loading }: { children: React.ReactNode; onClick?: () => void; tone?: "ghost" | "primary" | "danger"; disabled?: boolean; loading?: boolean }) => (
    <button
        type="button" onClick={onClick} disabled={disabled || loading}
        className={`inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-bold transition disabled:cursor-default disabled:opacity-40 ${tone === "primary" ? "bg-[var(--color-primary)] text-white hover:bg-[var(--color-primary-dark)]" : tone === "danger" ? "bg-red-600 text-white hover:bg-red-700" : "text-slate-600 hover:bg-slate-100"}`}
    >
        {loading && <Loader2 size={13} className="animate-spin" />}
        {children}
    </button>
)

export const Modal = ({ title, sub, onClose, children, footer, wide }: { title: string; sub?: string; onClose: () => void; children: React.ReactNode; footer?: React.ReactNode; wide?: boolean }) => {
    useEffect(() => {
        const k = (e: KeyboardEvent) => { if (e.key === "Escape") onClose() }
        document.addEventListener("keydown", k)
        return () => document.removeEventListener("keydown", k)
    }, [onClose])
    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[1px]" onMouseDown={onClose}>
            <div role="dialog" aria-label={title} onMouseDown={(e) => e.stopPropagation()} className={`flex max-h-[85vh] w-full flex-col overflow-hidden rounded-2xl bg-white shadow-2xl ${wide ? "max-w-xl" : "max-w-md"}`}>
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="min-w-0">
                        <h3 className="truncate text-base font-extrabold text-slate-900">{title}</h3>
                        {sub && <p className="mt-0.5 text-xs text-slate-500">{sub}</p>}
                    </div>
                    <button type="button" aria-label="Close" onClick={onClose} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"><X size={18} /></button>
                </div>
                <div className="flex-1 overflow-y-auto p-5">{children}</div>
                {footer && <div className="flex justify-end gap-2 border-t border-slate-100 px-5 py-3">{footer}</div>}
            </div>
        </div>
    )
}

/** Advanced / rarely-needed stuff lives in these so it never competes with the main flow. */
export const Collapsible = ({ title, summary, icon: Icon, children }: { title: string; summary?: string; icon?: React.ElementType; children: React.ReactNode }) => {
    const [open, setOpen] = useState(true)
    return (
        <section className={card}>
            <button type="button" aria-expanded={open} onClick={() => setOpen((v) => !v)} className="flex w-full cursor-pointer items-center gap-3 px-5 py-4 text-left">
                {Icon && <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-100 text-slate-600"><Icon size={17} /></span>}
                <span className="min-w-0 flex-1">
                    <span className="block text-sm font-extrabold text-slate-900">{title}</span>
                    {summary && <span className="block truncate text-xs text-slate-500">{summary}</span>}
                </span>
                <ChevronDown size={16} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {open && <div className="border-t border-slate-100 p-5">{children}</div>}
        </section>
    )
}

export const highlightVars = (text: string) =>
    text.split(/(\{\{\s*[\w.]+\s*\}\})/g).map((part, i) =>
        /^\{\{/.test(part)
            ? <span key={i} className="rounded bg-[var(--color-primary-lighter)] px-1 font-semibold text-[var(--color-primary)]">{part}</span>
            : <React.Fragment key={i}>{part}</React.Fragment>
    )

// Searchable template dropdown. Only receives templates of the right kind.
export const TemplatePicker = ({
    value, options, fallbackName, onChange, placeholder, emptyText,
}: {
    value: string | null
    options: WebhookTemplate[]
    fallbackName?: string
    onChange: (id: string | null) => void
    placeholder: string
    emptyText?: string
}) => {
    const [open, setOpen] = useState(false)
    const [q, setQ] = useState("")
    const root = useRef<HTMLDivElement>(null)
    const search = useRef<HTMLInputElement>(null)

    useEffect(() => {
        if (!open) return
        const close = () => { setOpen(false); setQ("") }
        const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) close() }
        const esc = (e: KeyboardEvent) => { if (e.key === "Escape") close() }
        document.addEventListener("mousedown", out)
        document.addEventListener("keydown", esc)
        setTimeout(() => search.current?.focus(), 0)
        return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc) }
    }, [open])

    const term = q.trim().toLowerCase()
    const shown = term ? options.filter((o) => `${o.name} ${o.subject || ""}`.toLowerCase().includes(term)) : options
    const cur = options.find((o) => o.id === value)
    const missing = !!value && !cur
    const label = cur?.name || (missing ? fallbackName || "Template unavailable" : "")
    const pick = (id: string | null) => { onChange(id); setOpen(false); setQ("") }

    return (
        <div ref={root} className="relative">
            <button
                type="button" aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((v) => !v)}
                className={`flex w-full cursor-pointer items-center justify-between gap-2 rounded-xl border bg-white px-3 py-2.5 text-left text-sm shadow-sm transition ${open ? "border-[var(--color-primary)] ring-4 ring-[var(--color-primary-lighter)]" : missing ? "border-amber-300" : "border-slate-200 hover:border-slate-300"}`}
            >
                <span className={`truncate ${label ? "font-semibold text-slate-900" : "text-slate-400"}`}>{label || placeholder}</span>
                <ChevronDown size={15} className={`shrink-0 text-slate-400 transition-transform ${open ? "rotate-180" : ""}`} />
            </button>
            {missing && (
                <p className="mt-1.5 flex items-start gap-1.5 text-xs font-semibold text-amber-700">
                    <AlertTriangle size={13} className="mt-0.5 shrink-0" /> This template is no longer available (inactive, deleted or not approved). Nothing is sent until you pick another.
                </p>
            )}
            {open && (
                <div className="absolute left-0 right-0 top-full z-30 mt-1.5 rounded-xl border border-slate-200 bg-white shadow-xl">
                    <div className="flex items-center gap-2 border-b border-slate-100 px-3 py-2">
                        <Search size={14} className="shrink-0 text-slate-400" />
                        <input ref={search} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search templates" className="w-full bg-transparent text-sm placeholder:text-slate-400 focus:outline-none" />
                    </div>
                    <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
                        <li role="option" aria-selected={!value} onClick={() => pick(null)} className="flex cursor-pointer items-center justify-between rounded-lg px-3 py-2 text-sm text-slate-500 hover:bg-slate-50">
                            <span>Don&apos;t send on this channel</span>
                            {!value && <Check size={14} className="text-[var(--color-primary)]" />}
                        </li>
                        {!shown.length && <li className="px-3 py-5 text-center text-xs text-slate-400">{options.length ? "No match" : emptyText || "No active templates of this type"}</li>}
                        {shown.map((o) => (
                            <li key={o.id} role="option" aria-selected={o.id === value} onClick={() => pick(o.id)} className={`flex cursor-pointer items-center justify-between gap-2 rounded-lg px-3 py-2 hover:bg-[var(--color-primary-lighter)] ${o.id === value ? "bg-[var(--color-primary-lighter)]/60" : ""}`}>
                                <span className="min-w-0">
                                    <span className="block truncate text-sm font-semibold text-slate-900">{o.name}</span>
                                    {(o.subject || o.body) && <span className="block truncate text-xs text-slate-400">{o.subject || o.body}</span>}
                                </span>
                                {o.id === value && <Check size={14} className="shrink-0 text-[var(--color-primary)]" />}
                            </li>
                        ))}
                    </ul>
                </div>
            )}
        </div>
    )
}