"use client"

import React, { useEffect, useRef, useState } from "react"
import { Plus } from "lucide-react"

// field = key saved in the agent's lead fields, token = what is written in the greeting,
// hi / en = what is said when the customer has no value
const VARS = [
    { field: "customerName", token: "name", label: "Name", hi: "aap", en: "there" },
    { field: "City", token: "city", label: "City", hi: "aapke city", en: "your city" },
    { field: "Location", token: "location", label: "Location", hi: "aapke area", en: "your area" },
    { field: "SubLocation", token: "sub location", label: "Sub location", hi: "aapke area", en: "your area" },
    { field: "Area", token: "area", label: "Area", hi: "aapke area", en: "your area" },
    { field: "Adderess", token: "address", label: "Address", hi: "aapke address", en: "your address" },
    { field: "Campaign", token: "campaign", label: "Campaign", hi: "humari service", en: "our service" },
    { field: "LeadType", token: "lead type", label: "Lead type", hi: "aapki enquiry", en: "your enquiry" },
    { field: "CustomerSubType", token: "customer sub type", label: "Sub type", hi: "aapki requirement", en: "your requirement" },
    { field: "Price", token: "price", label: "Price", hi: "aapka budget", en: "your budget" },
    { field: "Facillities", token: "facilities", label: "Facilities", hi: "facilities", en: "facilities" },
]

const uses = (text: string, token: string) =>
    new RegExp(`\\{\\{\\s*${token}\\s*(\\|[^{}]*)?\\}\\}`, "i").test(text)

export default function GreetingField({ value, language, leadFields, inputClass, onChange }: {
    value: string; language: string; leadFields: string[]; inputClass: string
    onChange: (greeting: string, leadFields: string[]) => void
}) {
    const [open, setOpen] = useState(false)
    const root = useRef<HTMLDivElement>(null)
    const input = useRef<HTMLInputElement>(null)
    const en = language === "en"

    useEffect(() => {
        if (!open) return
        const out = (e: MouseEvent) => { if (!root.current?.contains(e.target as Node)) setOpen(false) }
        const esc = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(false) }
        document.addEventListener("mousedown", out)
        document.addEventListener("keydown", esc)
        return () => { document.removeEventListener("mousedown", out); document.removeEventListener("keydown", esc) }
    }, [open])

    // puts the variable where the cursor is, and ticks that lead detail
    const insert = (v: (typeof VARS)[number]) => {
        const el = input.current
        const start = el?.selectionStart ?? value.length
        const end = el?.selectionEnd ?? value.length
        const text = `{{${v.token}|${en ? v.en : v.hi}}}`
        onChange(value.slice(0, start) + text + value.slice(end), [...leadFields, v.field])
        setOpen(false)
        requestAnimationFrame(() => { el?.focus(); el?.setSelectionRange(start + text.length, start + text.length) })
    }

    const notTicked = VARS.filter((v) => uses(value, v.token) && !leadFields.includes(v.field))
    const wrongStyle = /\[[^\]]*\]|\{[^{}]*\}/.test(value.replace(/\{\{[^{}]*\}\}/g, ""))
    const withoutDetails = value.replace(/\{\{[^{}|]*(?:\|([^{}]*))?\}\}/g, (_, fallback) => fallback || "")

    return (
        <div ref={root} className="relative">
            <div className="mb-1.5 flex items-center justify-between gap-2">
                <span className="text-[13px] font-semibold text-slate-700">Opening greeting</span>
                <button type="button" aria-expanded={open} onClick={() => setOpen((o) => !o)}
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[var(--color-primary)] hover:bg-[var(--color-primary-lighter)]">
                    <Plus size={13} /> Variable
                </button>
            </div>

            {open && (
                <div className="absolute right-0 top-8 z-30 flex w-72 flex-wrap gap-1.5 rounded-xl border border-slate-200 bg-white p-3 shadow-xl">
                    {VARS.map((v) => (
                        <button key={v.field} type="button" onClick={() => insert(v)}
                            className="cursor-pointer rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-700 hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-lighter)]">
                            {v.label}
                        </button>
                    ))}
                </div>
            )}

            <input ref={input} className={inputClass} value={value} onChange={(e) => onChange(e.target.value, leadFields)}
                placeholder={en ? "Hello! This is Priya, am I speaking with..." : "Namaste! Main Priya bol rahi hoon..."} />

            <span className="mt-1.5 block text-xs text-slate-500">
                {value.includes("{{") ? `Without customer details: “${withoutDetails}”` : "Spoken as soon as the call connects."}
            </span>
            {notTicked.length > 0 && (
                <span className="mt-1 block text-xs text-amber-600">
                    Not ticked in Lead details: {notTicked.map((v) => v.label).join(", ")}. {" "}
                    <button type="button" className="cursor-pointer font-semibold underline"
                        onClick={() => onChange(value, [...leadFields, ...notTicked.map((v) => v.field)])}>Tick now</button>
                </span>
            )}
            {wrongStyle && <span className="mt-1 block text-xs text-amber-600">[name] or {"{name}"} won’t be replaced. Use the Variable button.</span>}
        </div>
    )
}