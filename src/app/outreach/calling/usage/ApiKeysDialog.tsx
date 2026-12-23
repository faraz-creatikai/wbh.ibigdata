"use client"

import React, { useCallback, useEffect, useState } from "react"
import toast from "react-hot-toast"
import { AlertTriangle, AudioLines, BrainCircuit, Eye, EyeOff, KeyRound, Loader2, X } from "lucide-react"
import { API_ROUTES } from "@/constants/ApiRoute"

type Id = "sarvam" | "bakbak"
type Status = Record<Id, { custom: boolean; last4: string | null }>

const TOOLS = [
    { id: "sarvam", name: "Sarvam", covers: "AI model and speech-to-text", icon: BrainCircuit, tone: "bg-indigo-50 text-indigo-600" },
    { id: "bakbak", name: "Bakbak", covers: "Voice", icon: AudioLines, tone: "bg-emerald-50 text-emerald-600" },
] as const

const outline = "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50"
const primary = "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white transition hover:bg-[var(--color-primary-dark)] disabled:opacity-50"

async function request(body?: Record<string, string>) {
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

export default function ApiKeysButton({ onChange }: { onChange: () => void }) {
    const [open, setOpen] = useState(false)
    const [status, setStatus] = useState<Status | null>(null)
    const [error, setError] = useState("")
    const [editing, setEditing] = useState<Id | null>(null)
    const [removing, setRemoving] = useState<Id | null>(null)
    const [value, setValue] = useState("")
    const [show, setShow] = useState(false)
    const [saving, setSaving] = useState(false)

    const load = useCallback(() => {
        setError("")
        request().then(setStatus).catch((e: Error) => setError(e.message))
    }, [])

    const edit = (id: Id | null) => {
        setEditing(id)
        setRemoving(null)
        setValue("")
        setShow(false)
    }

    const close = useCallback(() => {
        if (saving) return
        setOpen(false)
        edit(null)
    }, [saving])

    useEffect(() => {
        if (!open) return
        const onKey = (e: KeyboardEvent) => e.key === "Escape" && close()
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [open, close])

    const save = async (id: Id, key: string) => {
        setSaving(true)
        try {
            setStatus(await request({ [`${id}Key`]: key }))
            edit(null)
            toast.success(key ? "Key saved" : "Using the default key")
            onChange()
        } catch (e) {
            toast.error(e instanceof Error ? e.message : "Request failed")
        } finally {
            setSaving(false)
        }
    }

    return (
        <>
            <button type="button" className={outline} onClick={() => { setOpen(true); load() }}>
                <KeyRound className="h-4 w-4" /> API keys
            </button>

            {open && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]" onClick={close}>
                    <div role="dialog" aria-modal="true" aria-labelledby="keys-title" onClick={(e) => e.stopPropagation()}
                        className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xl">
                        <div className="flex items-start justify-between gap-3 border-b border-slate-200 bg-slate-50/80 px-6 py-4">
                            <div>
                                <h3 id="keys-title" className="text-base font-bold text-slate-900">API keys</h3>
                                <p className="text-xs text-slate-500">Add your own key, or keep using the default one.</p>
                            </div>
                            <button type="button" aria-label="Close" disabled={saving} onClick={close} className="cursor-pointer rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"><X size={18} /></button>
                        </div>

                        <div className="space-y-3 p-6">
                            {error ? (
                                <div role="alert" className="space-y-3 text-center text-sm text-red-700">
                                    <p>{error}</p>
                                    <button type="button" className={outline} onClick={load}>Try again</button>
                                </div>
                            ) : !status ? (
                                <Loader2 className="mx-auto my-8 h-6 w-6 animate-spin text-slate-400" />
                            ) : TOOLS.map(({ id, name, covers, icon: Icon, tone }) => {
                                const { custom, last4 } = status[id]
                                const isEditing = editing === id
                                return (
                                    <div key={id} className={`rounded-xl border p-4 transition ${isEditing ? "border-[var(--color-primary)]" : "border-slate-200"}`}>
                                        <div className="flex items-center gap-3">
                                            <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${tone}`}><Icon size={18} /></span>
                                            <div className="min-w-0 flex-1">
                                                <p className="text-sm font-bold text-slate-900">{name}</p>
                                                <p className="text-xs text-slate-500">{covers}</p>
                                            </div>
                                            <span className={`whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium ${custom ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}>
                                                {custom ? `Your key ••••${last4}` : "Default key"}
                                            </span>
                                        </div>

                                        {isEditing ? (
                                            <form onSubmit={(e) => { e.preventDefault(); if (value.trim() && !saving) save(id, value.trim()) }} className="mt-4 space-y-3">
                                                <div className="flex items-center rounded-xl border border-slate-200 px-3 focus-within:border-[var(--color-primary)] focus-within:ring-4 focus-within:ring-[var(--color-primary-lighter)]">
                                                    <input type={show ? "text" : "password"} autoFocus autoComplete="new-password" spellCheck={false}
                                                        aria-label={`${name} API key`} placeholder={`Paste your ${name} key`} value={value}
                                                        onChange={(e) => setValue(e.target.value)}
                                                        className="w-full bg-transparent py-2.5 text-sm !border-0 !outline-none !ring-0 !shadow-none" />
                                                    <button type="button" aria-label={show ? "Hide key" : "Show key"} onClick={() => setShow((v) => !v)} className="cursor-pointer pl-2 text-slate-400 hover:text-slate-600">
                                                        {show ? <EyeOff size={16} /> : <Eye size={16} />}
                                                    </button>
                                                </div>
                                                <div className="flex justify-end gap-2">
                                                    <button type="button" className={outline} disabled={saving} onClick={() => edit(null)}>Cancel</button>
                                                    <button type="submit" className={primary} disabled={!value.trim() || saving}>
                                                        {saving && <Loader2 size={14} className="animate-spin" />} {saving ? "Saving" : "Save key"}
                                                    </button>
                                                </div>
                                            </form>
                                        ) : removing === id ? (
                                            <div role="alert" className="mt-4 rounded-lg border border-red-100 bg-red-50 p-3">
                                                <p className="flex items-center gap-2 text-sm font-semibold text-red-800"><AlertTriangle size={15} /> Remove your {name} key?</p>
                                                <p className="mt-1 text-xs text-slate-600">The default key will be used instead.</p>
                                                <div className="mt-3 flex justify-end gap-2">
                                                    <button type="button" autoFocus className={outline} disabled={saving} onClick={() => setRemoving(null)}>Cancel</button>
                                                    <button type="button" disabled={saving} onClick={() => save(id, "")} className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-red-700 disabled:opacity-50">
                                                        {saving && <Loader2 size={14} className="animate-spin" />} {saving ? "Removing" : "Remove key"}
                                                    </button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="mt-4 flex justify-end gap-2">
                                                {custom && <button type="button" disabled={saving} onClick={() => { edit(null); setRemoving(id) }} className="cursor-pointer px-3 py-2 text-sm font-medium text-red-600 hover:underline">Remove key</button>}
                                                <button type="button" className={outline} disabled={saving} onClick={() => edit(id)}>{custom ? "Replace key" : "Add your key"}</button>
                                            </div>
                                        )}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </>
    )
}