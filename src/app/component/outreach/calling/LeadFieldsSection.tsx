"use client"

import React from "react"
import { Contact } from "lucide-react"

// Keys must match LEAD_FIELDS in the CRM backend (utils/leadContext.js)
const OPTIONS: [string, string][] = [
    ["customerName", "Name"], ["Campaign", "Campaign"], ["CustomerType", "Customer type"],
    ["CustomerSubType", "Customer sub type"], ["LeadType", "Lead type"], ["LeadTemperature", "Lead temperature"],
    ["City", "City"], ["Location", "Location"], ["SubLocation", "Sub location"], ["Area", "Area"],
    ["Adderess", "Address"], ["Email", "Email"], ["Facillities", "Facilities"], ["Price", "Price"],
    ["ReferenceId", "Reference ID"], ["CustomerDate", "Customer date"], ["CustomerYear", "Customer year"],
    ["GoogleMap", "Google Map link"], ["URL", "URL"], ["Description", "Description"],
]

// Fixed order, so ticking and unticking a box does not leave the form looking "unsaved"
export const cleanLeadFields = (v: unknown): string[] =>
    Array.isArray(v) ? OPTIONS.map(([key]) => key).filter((key) => v.includes(key)) : []

export default function LeadFieldsSection({ value, onChange }: { value: string[]; onChange: (v: string[]) => void }) {
    const toggle = (key: string) =>
        onChange(cleanLeadFields(value.includes(key) ? value.filter((k) => k !== key) : [...value, key]))

    return (
        <section className="space-y-4 border-b border-slate-100 p-6">
            <div className="flex items-start justify-between gap-3">
                <div>
                    <h2 className="flex items-center gap-2 text-sm font-bold text-slate-900">
                        <Contact size={16} className="text-[var(--color-primary)]" />Lead details
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                        What the agent knows about the customer before speaking. Not used for typed numbers or test calls.
                    </p>
                </div>
                {value.length > 0 && (
                    <button type="button" onClick={() => onChange([])} className="shrink-0 text-xs font-semibold text-slate-400 hover:text-slate-700 cursor-pointer">
                        Clear ({value.length})
                    </button>
                )}
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {OPTIONS.map(([key, label]) => (
                    <label key={key} className={`flex cursor-pointer items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium ${value.includes(key) ? "border-[var(--color-primary)] bg-[var(--color-primary-lighter)]" : "border-slate-200 text-slate-600"}`}>
                        <input type="checkbox" checked={value.includes(key)} onChange={() => toggle(key)} className="accent-[var(--color-primary)]" />
                        {label}
                    </label>
                ))}
            </div>
        </section>
    )
}