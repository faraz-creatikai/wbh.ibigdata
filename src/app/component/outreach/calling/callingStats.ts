import { API_ROUTES } from "@/constants/ApiRoute"
import type { CampaignRun } from "@/store/masters/outreachcampaign/outreachcampaign.interface"

export type Outcome = "answered" | "no_answer" | "voicemail" | "failed" | "skipped" | "in_progress" | "unknown"
export type Stats = Record<Outcome, number> & { talkSeconds: number; costInr: number }
export type Run = CampaignRun & { stats: Stats }
export type Row = {
    id: string; name: string; phone: string; outcome: Outcome; detail: string | null; callId: string | null
    durationSec: number; costInr: number; notes: string | null; recordingUrl: string | null
}

export const LABELS: Record<Outcome, string> = {
    answered: "Answered", no_answer: "No answer", voicemail: "Voicemail", failed: "Failed",
    skipped: "Skipped", in_progress: "On call", unknown: "No details",
}
const TONES: Partial<Record<Outcome, string>> = {
    answered: "bg-emerald-50 text-emerald-700", no_answer: "bg-amber-50 text-amber-700",
    voicemail: "bg-violet-50 text-violet-700", failed: "bg-red-50 text-red-700",
}
export const tone = (o: Outcome) => TONES[o] ?? "bg-slate-50 text-slate-600"
export const time = (s: number) => (s >= 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s}s`)
export const inr = (n: number) => `₹${n.toFixed(2)}`

const BASE = API_ROUTES.OUTREACHCALLING.VOICES.replace(/\/voices$/, "/campaign-stats")

async function get<T>(path: string): Promise<T> {
    const res = await fetch(`${BASE}/${path}`, { credentials: "include" })
    const json = await res.json().catch(() => null)
    if (!res.ok || !json) throw new Error(json?.message || `Request failed (${res.status})`)
    return json
}
export const getRuns = (id: string, page = 1, limit = 5) => get<{ total: number; data: Run[] }>(`${id}?page=${page}&limit=${limit}`)
export const getRun = (id: string, runId: string) => get<{ data: Run & { rows: Row[] } }>(`${id}/runs/${runId}`)