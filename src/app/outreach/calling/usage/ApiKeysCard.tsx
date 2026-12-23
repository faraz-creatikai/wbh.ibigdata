"use client"

import React, { useEffect, useState } from "react"
import toast from "react-hot-toast"
import { API_ROUTES } from "@/constants/ApiRoute"

type Id = "sarvam" | "bakbak"
type Status = Record<Id, { custom: boolean; last4: string | null }>

export default function ApiKeysCard({ onChange }: { onChange: () => void }) {
    const [status, setStatus] = useState<Status | null>(null)
    const [values, setValues] = useState<Record<Id, string>>({ sarvam: "", bakbak: "" })
    const [saving, setSaving] = useState(false)

    const call = async (body?: Record<string, string>) => {
        const res = await fetch(API_ROUTES.OUTREACHCALLING.KEYS, {
            method: body ? "PUT" : "GET",
            headers: { "Content-Type": "application/json" },
            credentials: "include",
            ...(body && { body: JSON.stringify(body) }),
        })
        const json = await res.json().catch(() => null)
        if (!res.ok) throw new Error(json?.message || "Request failed")
        return json.data as Status
    }

    useEffect(() => { call().then(setStatus).catch(() => setStatus(null)) }, [])

    const save = async (id: Id, value: string) => {
        setSaving(true)
        try {
            setStatus(await call({ [`${id}Key`]: value }))
            setValues((v) => ({ ...v, [id]: "" }))
            toast.success(value ? "Key saved" : "Using the default key")
            onChange()
        } catch (e: any) {
            toast.error(e.message)
        } finally {
            setSaving(false)
        }
    }

    if (!status) return null

    return (
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
            <h2 className="text-sm font-bold text-slate-900">Your API keys</h2>
            <p className="mb-4 text-xs text-slate-500">Optional. Without your own key, the default key is used.</p>
            <div className="grid gap-4 md:grid-cols-2">
                {(["sarvam", "bakbak"] as Id[]).map((id) => (
                    <form key={id} onSubmit={(e) => { e.preventDefault(); save(id, values[id].trim()) }} className="space-y-2">
                        <label className="block text-sm font-semibold text-slate-800">
                            {id === "sarvam" ? "Sarvam (AI model and speech-to-text)" : "Bakbak (voice)"}
                            <input type="password" autoComplete="new-password" value={values[id]}
                                onChange={(e) => setValues((v) => ({ ...v, [id]: e.target.value }))}
                                placeholder={status[id].custom ? `Your key ending ${status[id].last4}` : "Using the default key"}
                                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-normal focus:border-[var(--color-primary)]" />
                        </label>
                        <div className="flex gap-2">
                            <button type="submit" disabled={saving || !values[id].trim()} className="cursor-pointer rounded-lg bg-[var(--color-primary)] px-3 py-1.5 text-xs font-bold text-white disabled:opacity-50">Save key</button>
                            {status[id].custom && (
                                <button type="button" disabled={saving} onClick={() => save(id, "")} className="cursor-pointer rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-slate-700">Remove key</button>
                            )}
                        </div>
                    </form>
                ))}
            </div>
        </div>
    )
}