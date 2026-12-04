"use client"
import React, { useCallback, useEffect, useState } from "react"
import {
    createApifyConfig, deleteApifyConfig, getApifyConfigs,
    setDefaultApifyConfig, testApifyConfig, updateApifyConfig,
} from "@/store/apify/apify"
import { ApifyConfigItem, ApifyConfigPayload } from "@/store/apify/apify.interface"

/* ───────── constants ───────── */
const DEFAULT_FB_ACTOR = "apify/facebook-groups-scraper"
const DEFAULT_IG_ACTOR = "apify/instagram-api-scraper"
const DEFAULT_LI_ACTOR = "harvestapi/linkedin-profile-search"

/* ───────── helpers ───────── */
const fmtDate = (iso: string | null) =>
    iso
        ? new Date(iso).toLocaleString([], { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })
        : "Never"

/* ───────── Apify logo ─────────
   Simplified inline mark. For the exact official logo, download it from
   Apify's brand page, save it as /public/apify-logo.svg, and replace this
   component with <img src="/apify-logo.svg" ... />                      */
const ApifyLogo = ({ size = 40 }: { size?: number }) => (
    <img
        src="https://apify.com/icon0.svg?icon0.0z-sy_vfu_0k9.svg?dpl=3dd86cb46b"
        alt="Apify"
        width={size}
        height={size}
        className="object-contain"
    />
)

/* ───────── small icons ───────── */
const Icon = ({ d, className = "w-4 h-4" }: { d: string; className?: string }) => (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round">
        <path d={d} />
    </svg>
)
const ICONS = {
    plus: "M12 5v14M5 12h14",
    edit: "M12 20h9M16.5 3.5a2.12 2.12 0 013 3L7 19l-4 1 1-4 12.5-12.5z",
    trash: "M3 6h18M8 6V4a2 2 0 012-2h4a2 2 0 012 2v2m3 0v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6h14zM10 11v6M14 11v6",
    star: "M12 2l3.09 6.26L22 9.27l-5 4.87L18.18 21 12 17.77 5.82 21 7 14.14 2 9.27l6.91-1.01L12 2z",
    check: "M20 6 9 17l-5-5",
    x: "M18 6 6 18M6 6l12 12",
    key: "M21 2l-2 2m-7.61 7.61a5.5 5.5 0 11-7.78 7.78 5.5 5.5 0 017.78-7.78zm0 0L15.5 7.5m0 0 3 3L22 7l-3-3m-3.5 3.5L19 4",
    eye: "M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8zM12 15a3 3 0 100-6 3 3 0 000 6z",
    eyeOff: "M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24M1 1l22 22",
    alert: "M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0zM12 9v4M12 17h.01",
    zap: "M13 2 3 14h9l-1 8 10-12h-9l1-8z",
}

const Spinner = ({ className = "w-4 h-4" }: { className?: string }) => (
    <svg className={`${className} animate-spin`} viewBox="0 0 24 24" fill="none">
        <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
        <path d="M22 12a10 10 0 00-10-10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
)

/* ───────── toast ───────── */
type Toast = { id: number; type: "success" | "error"; text: string }

const ToastStack = ({ toasts, onClose }: { toasts: Toast[]; onClose: (id: number) => void }) => (
    <div className="fixed top-5 right-5 z-[100] flex flex-col gap-2">
        {toasts.map(t => (
            <div key={t.id}
                className={`flex items-center gap-2.5 pl-3 pr-2 py-2.5 rounded-xl shadow-lg border text-sm bg-white animate-[toast-in_.25s_ease] ${t.type === "success" ? "border-emerald-200 text-emerald-800" : "border-red-200 text-red-700"
                    }`}>
                <span className={`w-5 h-5 rounded-full flex items-center justify-center text-white ${t.type === "success" ? "bg-emerald-500" : "bg-red-500"}`}>
                    <Icon d={t.type === "success" ? ICONS.check : ICONS.x} className="w-3 h-3" />
                </span>
                <span className="max-w-[320px]">{t.text}</span>
                <button onClick={() => onClose(t.id)} className="p-1 rounded-md hover:bg-gray-100 text-gray-400">
                    <Icon d={ICONS.x} className="w-3 h-3" />
                </button>
            </div>
        ))}
    </div>
)

/* ───────── modal shell ───────── */
const Modal = ({ children, onClose, widthClass = "max-w-lg" }: { children: React.ReactNode; onClose: () => void; widthClass?: string }) => {
    useEffect(() => {
        const onKey = (e: globalThis.KeyboardEvent) => { if (e.key === "Escape") onClose() }
        window.addEventListener("keydown", onKey)
        return () => window.removeEventListener("keydown", onKey)
    }, [onClose])

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/40 backdrop-blur-[2px] animate-[fade-in_.15s_ease]"
            onMouseDown={e => { if (e.target === e.currentTarget) onClose() }}>
            <div className={`w-full ${widthClass} bg-white rounded-2xl shadow-2xl border border-gray-100 animate-[pop-in_.2s_ease]`}>
                {children}
            </div>
        </div>
    )
}

/* ───────── toggle ───────── */
const Switch = ({ checked, onChange, disabled }: { checked: boolean; onChange: (v: boolean) => void; disabled?: boolean }) => (
    <button type="button" role="switch" aria-checked={checked} disabled={disabled} onClick={() => onChange(!checked)}
        className={`relative w-9 h-5 rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-[var(--color-primary)]" : "bg-gray-300"}`}>
        <span className={`absolute top-0.5 left-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${checked ? "translate-x-4" : ""}`} />
    </button>
)

/* ───────── form modal ───────── */
interface FormState { name: string; apiToken: string; facebookActorId: string; instagramActorId: string; linkedinActorId: string; isDefault: boolean; isActive: boolean }

const ConfigFormModal = ({
    editing, saving, onClose, onSubmit,
}: {
    editing: ApifyConfigItem | null
    saving: boolean
    onClose: () => void
    onSubmit: (payload: ApifyConfigPayload) => void
}) => {
    const [form, setForm] = useState<FormState>({
        name: editing?.name ?? "",
        apiToken: "",
        facebookActorId: editing?.facebookActorId ?? DEFAULT_FB_ACTOR,
        instagramActorId: editing?.instagramActorId ?? DEFAULT_IG_ACTOR,
        linkedinActorId: editing?.linkedinActorId ?? DEFAULT_LI_ACTOR,
        isDefault: editing?.isDefault ?? false,
        isActive: editing?.isActive ?? true,
    })
    const [showToken, setShowToken] = useState(false)
    const [touched, setTouched] = useState(false)

    const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setForm(f => ({ ...f, [k]: v }))

    const nameErr = touched && !form.name.trim()
    const tokenErr = touched && !editing && !form.apiToken.trim()

    const submit = (e: React.FormEvent) => {
        e.preventDefault()
        setTouched(true)
        if (!form.name.trim() || (!editing && !form.apiToken.trim())) return

        const payload: ApifyConfigPayload = {
            name: form.name.trim(),
            facebookActorId: form.facebookActorId.trim(),
            instagramActorId: form.instagramActorId.trim(),
            linkedinActorId: form.linkedinActorId.trim(),
            isDefault: form.isDefault,
        }
        if (form.apiToken.trim()) payload.apiToken = form.apiToken.trim()
        if (editing) payload.isActive = form.isActive
        onSubmit(payload)
    }

    const input = "w-full px-3 py-2 text-sm rounded-lg border bg-white text-gray-800 placeholder-gray-400 outline-none transition focus:ring-2 focus:ring-[var(--color-primary-light)] focus:border-[var(--color-primary)]"

    return (
        <Modal onClose={saving ? () => { } : onClose}>
            <form onSubmit={submit}>
                <div className="flex items-center gap-3 px-6 pt-6 pb-4">
                    <ApifyLogo size={36} />
                    <div>
                        <h2 className="text-base font-semibold text-gray-900">{editing ? "Edit configuration" : "Add Apify configuration"}</h2>
                        <p className="text-xs text-gray-500">Used for mining and scraping from your own Apify account.</p>
                    </div>
                </div>

                <div className="px-6 pb-2 flex flex-col gap-4">
                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">Name</label>
                        <input className={`${input} ${nameErr ? "border-red-300" : "border-gray-200"}`} placeholder="e.g. Main Apify account"
                            value={form.name} onChange={e => set("name", e.target.value)} autoFocus />
                        {nameErr && <p className="text-xs text-red-500 mt-1">Name is required</p>}
                    </div>

                    <div>
                        <label className="block text-xs font-medium text-gray-600 mb-1">
                            API token {editing && <span className="font-normal text-gray-400">(leave empty to keep ••••{editing.tokenLast4})</span>}
                        </label>
                        <div className="relative">
                            <input type={showToken ? "text" : "password"} autoComplete="off"
                                className={`${input} pr-10 font-mono ${tokenErr ? "border-red-300" : "border-gray-200"}`}
                                placeholder={editing ? "Enter a new token to replace" : "apify_api_xxxxxxxxxxxx"}
                                value={form.apiToken} onChange={e => set("apiToken", e.target.value)} />
                            <button type="button" onClick={() => setShowToken(v => !v)}
                                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-gray-400 hover:text-gray-600">
                                <Icon d={showToken ? ICONS.eyeOff : ICONS.eye} />
                            </button>
                        </div>
                        {tokenErr && <p className="text-xs text-red-500 mt-1">API token is required</p>}
                        <p className="text-[11px] text-gray-400 mt-1">Find it in Apify Console → Settings → API &amp; Integrations. It is stored encrypted.</p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Facebook actor</label>
                            <input className={`${input} border-gray-200 font-mono text-xs`} value={form.facebookActorId}
                                onChange={e => set("facebookActorId", e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">Instagram actor</label>
                            <input className={`${input} border-gray-200 font-mono text-xs`} value={form.instagramActorId}
                                onChange={e => set("instagramActorId", e.target.value)} />
                        </div>
                        <div>
                            <label className="block text-xs font-medium text-gray-600 mb-1">LinkedIn actor</label>
                            <input className={`${input} border-gray-200 font-mono text-xs`} value={form.linkedinActorId}
                                onChange={e => set("linkedinActorId", e.target.value)} />
                            <p className="text-[11px] text-gray-400 mt-1">
                                A profile actor returns people (name, headline, company). A post actor returns posts with engagement. Change this field to switch.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl bg-gray-50 border border-gray-100 divide-y divide-gray-100">
                        <div className="flex items-center justify-between px-4 py-3">
                            <div>
                                <p className="text-sm font-medium text-gray-800">Set as default</p>
                                <p className="text-xs text-gray-500">Used automatically when scraping</p>
                            </div>
                            <Switch checked={form.isDefault} onChange={v => set("isDefault", v)} disabled={editing?.isDefault} />
                        </div>
                        {editing && (
                            <div className="flex items-center justify-between px-4 py-3">
                                <div>
                                    <p className="text-sm font-medium text-gray-800">Active</p>
                                    <p className="text-xs text-gray-500">Disabled configs are never used</p>
                                </div>
                                <Switch checked={form.isActive} onChange={v => set("isActive", v)} />
                            </div>
                        )}
                    </div>
                </div>

                <div className="flex justify-end gap-2 px-6 py-4 mt-2 border-t border-gray-100">
                    <button type="button" onClick={onClose} disabled={saving}
                        className="px-4 py-2 text-sm font-medium rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-50">Cancel</button>
                    <button type="submit" disabled={saving}
                        className="flex items-center gap-2 px-4 py-2 text-sm font-semibold rounded-lg text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] active:bg-[var(--color-primary-darker)] disabled:opacity-60 transition">
                        {saving && <Spinner />}
                        {editing ? "Save changes" : "Add configuration"}
                    </button>
                </div>
            </form>
        </Modal>
    )
}

/* ───────── delete dialog ───────── */
const DeleteDialog = ({
    config, deleting, onCancel, onConfirm,
}: { config: ApifyConfigItem; deleting: boolean; onCancel: () => void; onConfirm: () => void }) => (
    <Modal onClose={deleting ? () => { } : onCancel} widthClass="max-w-md">
        <div className="p-6">
            <div className="w-12 h-12 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-4">
                <Icon d={ICONS.alert} className="w-6 h-6 text-red-500" />
            </div>
            <h3 className="text-center text-base font-semibold text-gray-900">Delete this configuration?</h3>
            <p className="text-center text-sm text-gray-500 mt-1.5">
                <span className="font-medium text-gray-700">“{config.name}”</span> and its saved token will be permanently removed.
                Scraping will stop working for it.
            </p>
            {config.isDefault && (
                <p className="mt-3 text-xs text-center text-amber-700 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">
                    This is your default configuration. Another one will be promoted if available.
                </p>
            )}
            <div className="flex gap-2 mt-6">
                <button onClick={onCancel} disabled={deleting}
                    className="flex-1 px-4 py-2.5 text-sm font-medium rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50 disabled:opacity-50">
                    Cancel
                </button>
                <button onClick={onConfirm} disabled={deleting}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg text-white bg-red-600 hover:bg-red-700 disabled:opacity-60">
                    {deleting && <Spinner />} Delete
                </button>
            </div>
        </div>
    </Modal>
)

/* ───────── config card ───────── */
const ConfigCard = ({
    config, busy, onEdit, onDelete, onTest, onMakeDefault, onToggleActive,
}: {
    config: ApifyConfigItem
    busy: "test" | "default" | "toggle" | null
    onEdit: () => void
    onDelete: () => void
    onTest: () => void
    onMakeDefault: () => void
    onToggleActive: (v: boolean) => void
}) => (
    <div className={`rounded-2xl border bg-white p-5 transition hover:shadow-md ${config.isDefault ? "border-[var(--color-primary-light)] shadow-sm" : "border-gray-200"
        } ${config.isActive ? "" : "opacity-75"}`}>
        <div className="flex items-start gap-3">
            <ApifyLogo size={40} />
            <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                    <h3 className="text-sm font-semibold text-gray-900 truncate">{config.name}</h3>
                    {config.isDefault && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-[var(--color-primary-lighter)] text-[var(--color-primary-darker)]">
                            <Icon d={ICONS.star} className="w-2.5 h-2.5" /> Default
                        </span>
                    )}
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${config.isActive ? "bg-emerald-50 text-emerald-700" : "bg-gray-100 text-gray-500"}`}>
                        {config.isActive ? "Active" : "Disabled"}
                    </span>
                </div>
                <p className="flex items-center gap-1.5 mt-1 text-xs text-gray-500 font-mono">
                    <Icon d={ICONS.key} className="w-3 h-3 text-gray-400" />
                    apify_api_••••••••{config.tokenLast4}
                </p>
            </div>
            <Switch checked={config.isActive} onChange={onToggleActive} disabled={busy === "toggle"} />
        </div>

        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 mt-4 text-xs">
            <div className="min-w-0">
                <dt className="text-gray-400">Facebook actor</dt>
                <dd className="text-gray-700 font-mono truncate" title={config.facebookActorId}>{config.facebookActorId}</dd>
            </div>
            <div className="min-w-0">
                <dt className="text-gray-400">Instagram actor</dt>
                <dd className="text-gray-700 font-mono truncate" title={config.instagramActorId}>{config.instagramActorId}</dd>
            </div>
            <div className="min-w-0 sm:col-span-2">
                <dt className="text-gray-400">LinkedIn actor</dt>
                <dd className="text-gray-700 font-mono truncate" title={config.linkedinActorId}>{config.linkedinActorId}</dd>
            </div>
            <div>
                <dt className="text-gray-400">Last used</dt>
                <dd className="text-gray-700">{fmtDate(config.lastUsedAt)}</dd>
            </div>
            <div>
                <dt className="text-gray-400">Added</dt>
                <dd className="text-gray-700">{fmtDate(config.createdAt)}</dd>
            </div>
        </dl>

        <div className="flex items-center gap-1.5 flex-wrap mt-4 pt-4 border-t border-gray-100">
            <button onClick={onTest} disabled={busy === "test"}
                className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg text-[var(--color-primary)] bg-[var(--color-primary-lighter)] hover:bg-[var(--color-primary-light)] disabled:opacity-60 transition">
                {busy === "test" ? <Spinner className="w-3 h-3" /> : <Icon d={ICONS.zap} className="w-3 h-3" />} Test token
            </button>
            {!config.isDefault && (
                <button onClick={onMakeDefault} disabled={busy === "default"}
                    className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-60">
                    {busy === "default" ? <Spinner className="w-3 h-3" /> : <Icon d={ICONS.star} className="w-3 h-3" />} Make default
                </button>
            )}
            <div className="ml-auto flex items-center gap-1">
                <button onClick={onEdit} title="Edit"
                    className="p-2 rounded-lg text-gray-500 hover:text-[var(--color-primary)] hover:bg-[var(--color-primary-lighter)] transition">
                    <Icon d={ICONS.edit} />
                </button>
                <button onClick={onDelete} title="Delete"
                    className="p-2 rounded-lg text-gray-500 hover:text-red-600 hover:bg-red-50 transition">
                    <Icon d={ICONS.trash} />
                </button>
            </div>
        </div>
    </div>
)

/* ───────── page ───────── */
export default function ApifyConfigPage() {
    const [configs, setConfigs] = useState<ApifyConfigItem[]>([])
    const [loading, setLoading] = useState(true)
    const [loadError, setLoadError] = useState<string | null>(null)

    const [formOpen, setFormOpen] = useState(false)
    const [editing, setEditing] = useState<ApifyConfigItem | null>(null)
    const [saving, setSaving] = useState(false)

    const [deleteTarget, setDeleteTarget] = useState<ApifyConfigItem | null>(null)
    const [deleting, setDeleting] = useState(false)

    const [busy, setBusy] = useState<Record<string, "test" | "default" | "toggle" | null>>({})
    const [toasts, setToasts] = useState<Toast[]>([])

    const toast = useCallback((type: Toast["type"], text: string) => {
        const id = Date.now() + Math.random()
        setToasts(t => [...t, { id, type, text }])
        setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4000)
    }, [])

    const load = useCallback(async () => {
        setLoading(true)
        const res = await getApifyConfigs()
        if (res.success) { setConfigs(res.data ?? []); setLoadError(null) }
        else setLoadError(res.message ?? "Failed to load configurations")
        setLoading(false)
    }, [])

    useEffect(() => { load() }, [load])

    const setBusyFor = (id: string, v: "test" | "default" | "toggle" | null) =>
        setBusy(b => ({ ...b, [id]: v }))

    const openCreate = () => { setEditing(null); setFormOpen(true) }
    const openEdit = (c: ApifyConfigItem) => { setEditing(c); setFormOpen(true) }

    const handleSubmit = async (payload: ApifyConfigPayload) => {
        setSaving(true)
        const res = editing ? await updateApifyConfig(editing.id, payload) : await createApifyConfig(payload)
        setSaving(false)
        if (!res.success) return toast("error", res.message ?? "Could not save configuration")
        toast("success", editing ? "Configuration updated" : "Configuration added")
        setFormOpen(false)
        setEditing(null)
        load()
    }

    const handleDelete = async () => {
        if (!deleteTarget) return
        setDeleting(true)
        const res = await deleteApifyConfig(deleteTarget.id)
        setDeleting(false)
        if (!res.success) return toast("error", res.message ?? "Could not delete configuration")
        toast("success", "Configuration deleted")
        setDeleteTarget(null)
        load()
    }

    const handleTest = async (c: ApifyConfigItem) => {
        setBusyFor(c.id, "test")
        const res = await testApifyConfig(c.id)
        setBusyFor(c.id, null)
        if (res.success) toast("success", res.data?.username ? `Token valid · signed in as ${res.data.username}` : "Token is valid")
        else toast("error", res.message ?? "Token test failed")
    }

    const handleMakeDefault = async (c: ApifyConfigItem) => {
        setBusyFor(c.id, "default")
        const res = await setDefaultApifyConfig(c.id)
        setBusyFor(c.id, null)
        if (!res.success) return toast("error", res.message ?? "Could not set default")
        toast("success", `“${c.name}” is now the default`)
        load()
    }

    const handleToggle = async (c: ApifyConfigItem, value: boolean) => {
        setBusyFor(c.id, "toggle")
        const res = await updateApifyConfig(c.id, { isActive: value })
        setBusyFor(c.id, null)
        if (!res.success) return toast("error", res.message ?? "Could not update status")
        setConfigs(list => list.map(x => (x.id === c.id ? { ...x, isActive: value } : x)))
        toast("success", value ? "Configuration enabled" : "Configuration disabled")
    }

    return (
        <div className=" bg-white rounded-lg min-h-[calc(100vh-100px)] p-6">
            <style>{`
        @keyframes fade-in { from { opacity: 0 } to { opacity: 1 } }
        @keyframes pop-in { from { opacity: 0; transform: translateY(8px) scale(.98) } to { opacity: 1; transform: none } }
        @keyframes toast-in { from { opacity: 0; transform: translateX(12px) } to { opacity: 1; transform: none } }
      `}</style>

            <ToastStack toasts={toasts} onClose={id => setToasts(t => t.filter(x => x.id !== id))} />

            <div className=" mx-auto">
                {/* header */}
                <div className="flex items-center gap-4 flex-wrap">
                    <ApifyLogo size={48} />
                    <div className="flex-1 min-w-[220px]">
                        <h1 className="text-xl font-bold text-gray-900">Apify Configuration</h1>
                        <p className="text-sm text-gray-500">Connect your own Apify account to power social mining and scraping.</p>
                    </div>
                    <button onClick={openCreate}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)] active:bg-[var(--color-primary-darker)] shadow-sm transition">
                        <Icon d={ICONS.plus} /> Add configuration
                    </button>
                </div>

                {/* info strip */}
                <div className="mt-5 flex items-start gap-3 rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] px-4 py-3">
                    <Icon d={ICONS.key} className="w-4 h-4 mt-0.5 text-[var(--color-primary)]" />
                    <p className="text-xs text-[var(--color-primary-darker)] leading-relaxed">
                        Tokens are encrypted before they are stored and are never shown again after saving. The <b>default</b> active
                        configuration is used for every scrape you run.
                    </p>
                </div>

                {/* content */}
                <div className="mt-6">
                    {loading ? (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {[0, 1].map(i => (
                                <div key={i} className="rounded-2xl border border-gray-200 bg-white p-5 animate-pulse">
                                    <div className="flex gap-3">
                                        <div className="w-10 h-10 rounded-xl bg-gray-100" />
                                        <div className="flex-1 space-y-2"><div className="h-3 w-1/2 bg-gray-100 rounded" /><div className="h-3 w-1/3 bg-gray-100 rounded" /></div>
                                    </div>
                                    <div className="h-16 bg-gray-50 rounded-lg mt-5" />
                                </div>
                            ))}
                        </div>
                    ) : loadError ? (
                        <div className="rounded-2xl border border-red-100 bg-white p-10 text-center">
                            <Icon d={ICONS.alert} className="w-8 h-8 text-red-400 mx-auto" />
                            <p className="text-sm font-semibold text-gray-800 mt-3">Couldn’t load configurations</p>
                            <p className="text-xs text-gray-500 mt-1">{loadError}</p>
                            <button onClick={load} className="mt-4 px-4 py-2 text-sm font-semibold rounded-lg text-[var(--color-primary)] bg-[var(--color-primary-lighter)] hover:bg-[var(--color-primary-light)]">
                                Try again
                            </button>
                        </div>
                    ) : configs.length === 0 ? (
                        <div className="rounded-2xl border border-dashed border-gray-300 bg-white p-12 text-center">
                            <div className="mx-auto w-fit"><ApifyLogo size={56} /></div>
                            <p className="text-base font-semibold text-gray-900 mt-4">No Apify configuration yet</p>
                            <p className="text-sm text-gray-500 mt-1 max-w-sm mx-auto">
                                Add your Apify API token to start scraping Facebook groups, Instagram hashtags and LinkedIn.
                            </p>
                            <button onClick={openCreate}
                                className="mt-5 inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-xl text-white bg-[var(--color-primary)] hover:bg-[var(--color-primary-dark)]">
                                <Icon d={ICONS.plus} /> Add your first configuration
                            </button>
                        </div>
                    ) : (
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                            {configs.map(c => (
                                <ConfigCard key={c.id} config={c} busy={busy[c.id] ?? null}
                                    onEdit={() => openEdit(c)}
                                    onDelete={() => setDeleteTarget(c)}
                                    onTest={() => handleTest(c)}
                                    onMakeDefault={() => handleMakeDefault(c)}
                                    onToggleActive={v => handleToggle(c, v)} />
                            ))}
                        </div>
                    )}
                </div>
            </div>

            {formOpen && (
                <ConfigFormModal
                    key={editing?.id ?? "new"}
                    editing={editing}
                    saving={saving}
                    onClose={() => { setFormOpen(false); setEditing(null) }}
                    onSubmit={handleSubmit}
                />
            )}

            {deleteTarget && (
                <DeleteDialog config={deleteTarget} deleting={deleting}
                    onCancel={() => setDeleteTarget(null)} onConfirm={handleDelete} />
            )}
        </div>
    )
}