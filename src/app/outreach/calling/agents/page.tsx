"use client"

import React, { useEffect, useMemo, useState } from "react"
import toast, { Toaster } from "react-hot-toast"
import {
  Plus,
  Pencil,
  Trash2,
  Search,
  Volume2,
  Cpu,
  Globe,
  Power,
  X,
  Loader2,
  AlertTriangle,
  Sparkles,
  PhoneForwarded,
  PhoneOff,
  Timer,
  Phone,
} from "lucide-react"
import {
  getOutreachAgents,
  getOutreachVoices,
  createOutreachAgent,
  updateOutreachAgent,
  deleteOutreachAgent,
} from "@/store/outreachcalling/outreachcalling"
import {
  OutreachVoice,
  OutreachVoiceAgent,
  CreateOutreachAgentPayload,
} from "@/store/outreachcalling/outreachcalling.interface"
import Link from "next/link"

const DEFAULT_MODEL = "sarvam-105b-conversations"

// ---------------------------------------------------------------------------
// Call Actions are written into the system prompt as a small managed block.
// Users never type tokens: they switch an action on and describe WHEN to use it.
// ---------------------------------------------------------------------------
const BLOCK_START = "### CALL ACTIONS (managed from the Call Actions panel)"
const BLOCK_END = "### END CALL ACTIONS"
const END_PREFIX = "- END THE CALL when: "
const END_SUFFIX = " -> finish your reply with [END_CALL]"
const TRF_PREFIX = "- TRANSFER TO A HUMAN when: "
const TRF_SUFFIX = " -> finish your reply with [TRANSFER_CALL]"

const splitActions = (prompt: string) => {
  const start = prompt.indexOf(BLOCK_START)
  const end = prompt.indexOf(BLOCK_END)
  if (start === -1 || end === -1 || end < start) {
    return { base: prompt, endWhen: "", transferWhen: "" }
  }
  const lines = prompt.slice(start, end).split(/\r?\n/)
  const grab = (prefix: string, suffix: string) => {
    const line = lines.find((l) => l.startsWith(prefix))
    return line ? line.slice(prefix.length).replace(suffix, "").trim() : ""
  }
  return {
    base: (prompt.slice(0, start) + prompt.slice(end + BLOCK_END.length)).trim(),
    endWhen: grab(END_PREFIX, END_SUFFIX),
    transferWhen: grab(TRF_PREFIX, TRF_SUFFIX),
  }
}

const buildPrompt = (base: string, endWhen: string, transferWhen: string) => {
  const one = (t: string) => t.trim().replace(/\s*\n\s*/g, " ")
  const lines: string[] = []
  if (endWhen.trim()) lines.push(END_PREFIX + one(endWhen) + END_SUFFIX)
  if (transferWhen.trim()) lines.push(TRF_PREFIX + one(transferWhen) + TRF_SUFFIX)
  if (!lines.length) return base.trim()
  return `${base.trim()}\n\n${BLOCK_START}\n${lines.join("\n")}\n${BLOCK_END}`
}

const Toggle = ({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) => (
  <button
    type="button"
    role="switch"
    aria-checked={on}
    aria-label={label}
    onClick={() => onChange(!on)}
    className={`relative h-5 w-9 shrink-0 rounded-full transition cursor-pointer ${on ? "bg-[var(--color-primary)]" : "bg-slate-300"}`}
  >
    <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-all ${on ? "left-[18px]" : "left-0.5"}`} />
  </button>
)

const inputCls =
  "w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"

const INITIAL_FORM: CreateOutreachAgentPayload = {
  name: "",
  language: "hinglish",
  ttsVoiceId: "",
  llmModel: DEFAULT_MODEL,
  greetingMessage: "",
  systemPrompt: "",
  maxCallDurationSec: "",
  transferNumber: "",
  transferAfterSec: "",
}

export default function OutreachAgentsPage() {
  const [agents, setAgents] = useState<OutreachVoiceAgent[]>([])
  const [voices, setVoices] = useState<OutreachVoice[]>([])
  const [loading, setLoading] = useState(true)

  // Filters
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL")

  // Create / Edit Dialog State
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingAgent, setEditingAgent] = useState<OutreachVoiceAgent | null>(null)
  const [form, setForm] = useState<CreateOutreachAgentPayload>(INITIAL_FORM)
  const [saving, setSaving] = useState(false)

  // Delete Confirmation Dialog State
  const [deleteTarget, setDeleteTarget] = useState<OutreachVoiceAgent | null>(null)
  const [deleting, setDeleting] = useState(false)

  // Row toggle loading state
  const [togglingId, setTogglingId] = useState<string | null>(null)

  // Call Actions panel state (switch on -> configure -> describe when)
  const [endOn, setEndOn] = useState(false)
  const [endWhen, setEndWhen] = useState("")
  const [transferOn, setTransferOn] = useState(false)
  const [transferWhen, setTransferWhen] = useState("")

  const sortedVoices = useMemo(() => {
    return [...voices].sort((a, b) => {
      const score = (v: OutreachVoice) =>
        v.model === "m1" && v.language === "hi" ? 0 : v.model === "m1" ? 1 : 2
      return score(a) - score(b)
    })
  }, [voices])

  const defaultVoiceId = useMemo(() => {
    const priya = sortedVoices.find((v) => v.name.toLowerCase().includes("priya") && v.model === "m1")
    return priya?.id || sortedVoices[0]?.id || ""
  }, [sortedVoices])

  const loadData = async () => {
    setLoading(true)
    const [agentsRes, voicesRes] = await Promise.all([
      getOutreachAgents(),
      getOutreachVoices(),
    ])

    if (!agentsRes.success) {
      toast.error(agentsRes.message || "Failed to load voice agents")
    } else {
      setAgents(agentsRes.data || [])
    }

    if (voicesRes.success) {
      setVoices(voicesRes.data || [])
    }
    setLoading(false)
  }

  useEffect(() => {
    loadData()
  }, [])

  const getVoiceDisplay = (voiceId: string) => {
    const found = voices.find((v) => v.id === voiceId)
    return found ? `${found.name} (${found.language} · ${found.model})` : voiceId
  }

  const filteredAgents = useMemo(() => {
    return agents.filter((agent) => {
      const matchesStatus =
        statusFilter === "ALL" ||
        (statusFilter === "ACTIVE" && agent.isActive) ||
        (statusFilter === "INACTIVE" && !agent.isActive)

      const q = searchQuery.trim().toLowerCase()
      const matchesSearch =
        !q ||
        agent.name.toLowerCase().includes(q) ||
        agent.language.toLowerCase().includes(q) ||
        (agent.greetingMessage || "").toLowerCase().includes(q) ||
        agent.systemPrompt.toLowerCase().includes(q)

      return matchesStatus && matchesSearch
    })
  }, [agents, searchQuery, statusFilter])

  const openCreateModal = () => {
    setEditingAgent(null)
    setForm({
      ...INITIAL_FORM,
      ttsVoiceId: defaultVoiceId,
      llmModel: DEFAULT_MODEL,
    })
    setEndOn(false)
    setEndWhen("")
    setTransferOn(false)
    setTransferWhen("")
    setIsFormOpen(true)
  }

  const openEditModal = (agent: OutreachVoiceAgent) => {
    setEditingAgent(agent)
    const validVoice = voices.some((v) => v.id === agent.ttsVoiceId)
      ? agent.ttsVoiceId
      : defaultVoiceId

    const parsed = splitActions(agent.systemPrompt || "")
    setEndOn(!!parsed.endWhen || !!agent.maxCallDurationSec)
    setEndWhen(parsed.endWhen)
    setTransferOn(!!agent.transferNumber)
    setTransferWhen(parsed.transferWhen)

    setForm({
      name: agent.name,
      language: agent.language || "hinglish",
      ttsVoiceId: validVoice,
      llmModel: DEFAULT_MODEL,
      greetingMessage: agent.greetingMessage || "",
      systemPrompt: parsed.base,
      maxCallDurationSec: agent.maxCallDurationSec ?? "",
      transferNumber: agent.transferNumber ?? "",
      transferAfterSec: agent.transferAfterSec ?? "",
    })
    setIsFormOpen(true)
  }

  const closeFormModal = () => {
    if (saving) return
    setIsFormOpen(false)
    setEditingAgent(null)
  }

  const handleSaveAgent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!form.name.trim() || !form.systemPrompt.trim()) {
      toast.error("Agent name and system prompt are required")
      return
    }

    // call-control validation (mirrors the Outreach server rules)
    const toSec = (v: unknown) => (v === "" || v === null || v === undefined ? null : Number(v))
    const maxSec = endOn ? toSec(form.maxCallDurationSec) : null
    const trfSec = transferOn ? toSec(form.transferAfterSec) : null
    const trfNumber = transferOn ? (form.transferNumber || "").replace(/[\s()-]/g, "") : ""

    if (transferOn && !trfNumber) {
      toast.error("Enter the number to transfer calls to, or switch Transfer off")
      return
    }

    if (maxSec !== null && (!Number.isInteger(maxSec) || maxSec < 10)) {
      toast.error("Auto-cut time must be a whole number of seconds (min 10)")
      return
    }
    if (trfSec !== null && (!Number.isInteger(trfSec) || trfSec < 5)) {
      toast.error("Auto-transfer time must be a whole number of seconds (min 5)")
      return
    }
    if (trfNumber && !/^\+?\d{8,15}$/.test(trfNumber)) {
      toast.error("Transfer number must include country code, e.g. +919876543210")
      return
    }
    if (trfSec !== null && !trfNumber) {
      toast.error("Auto-transfer needs a transfer number")
      return
    }
    if (trfSec !== null && maxSec !== null && trfSec >= maxSec) {
      toast.error("Auto-transfer time must be smaller than auto-cut time")
      return
    }

    setSaving(true)
    const payload: CreateOutreachAgentPayload = {
      name: form.name.trim(),
      language: form.language,
      ttsVoiceId: form.ttsVoiceId || defaultVoiceId,
      llmModel: form.llmModel || DEFAULT_MODEL,
      greetingMessage: form.greetingMessage?.trim() || null,
      systemPrompt: buildPrompt(form.systemPrompt, endOn ? endWhen : "", transferOn ? transferWhen : ""),
      // null clears the setting (feature off)
      maxCallDurationSec: maxSec,
      transferNumber: trfNumber || null,
      transferAfterSec: trfSec,
    }

    const res = editingAgent
      ? await updateOutreachAgent(editingAgent.id, payload)
      : await createOutreachAgent(payload)

    setSaving(false)

    if (!res.success) {
      toast.error(res.message || "Could not save voice agent")
      return
    }

    toast.success(editingAgent ? "Voice agent updated" : "Voice agent created")
    setIsFormOpen(false)
    setEditingAgent(null)
    loadData()
  }

  const handleToggleStatus = async (agent: OutreachVoiceAgent) => {
    setTogglingId(agent.id)
    const nextState = !agent.isActive
    const res = await updateOutreachAgent(agent.id, { isActive: nextState })
    setTogglingId(null)

    if (!res.success) {
      toast.error(res.message || "Failed to update agent status")
      return
    }

    toast.success(nextState ? `${agent.name} enabled` : `${agent.name} disabled`)
    setAgents((prev) =>
      prev.map((item) => (item.id === agent.id ? { ...item, isActive: nextState } : item))
    )
  }

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    const res = await deleteOutreachAgent(deleteTarget.id)
    setDeleting(false)

    if (!res.success) {
      toast.error(res.message || "Failed to delete voice agent")
      return
    }

    toast.success(`"${deleteTarget.name}" deleted`)
    setAgents((prev) => prev.filter((item) => item.id !== deleteTarget.id))
    setDeleteTarget(null)
  }

  const activeCount = useMemo(() => agents.filter((a) => a.isActive).length, [agents])

  return (
    <div className="min-h-screen w-full bg-white rounded-2xl overflow-hidden text-slate-900">
      <Toaster position="top-right" toastOptions={{ duration: 3500 }} />

      {/* Top Header Bar */}
      <div className="w-full border-b border-slate-200 bg-white px-6 py-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
              <img
                src="/taskbot.png"
                alt="Voice Agent Bot"
                className="h-full w-full object-contain"
              />
            </div>
            <div>
              <div className="flex items-center gap-2.5">
                <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                  AI Voice Agents
                </h1>
                <span className="rounded-full bg-[var(--color-primary-lighter)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-primary)]">
                  {activeCount} Active / {agents.length} Total
                </span>
              </div>
              <p className="mt-0.5 text-sm text-slate-500">
                Configure calling personas, voice profiles, greetings, and conversation prompts
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">

            <Link
              href="/outreach/calling"
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50 cursor-pointer"
            >
              <Phone className="h-4 w-4" />
              Open Dialer
            </Link>

            <Link
              href="/outreach/calling/agents/add"
              //type="button"
              //onClick={openCreateModal}
              className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2.5 text-sm font-medium text-white shadow-xs transition hover:bg-[var(--color-primary-dark)] active:bg-[var(--color-primary-darker)] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              Create Voice Agent
            </Link>
          </div>
        </div>
      </div>

      {/* Main Full-Width Content */}
      <div className="w-full px-6 py-6">
        {/* Filter & Search Toolbar */}
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs">
          <div className="relative min-w-[260px] flex-1 max-w-md">
            <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search agents by name, greeting, or prompt..."
              className="w-full rounded-lg border border-slate-200 bg-slate-50 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder-slate-400 transition focus:border-[var(--color-primary)] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 p-1">
            {(["ALL", "ACTIVE", "INACTIVE"] as const).map((tab) => {
              const isSelected = statusFilter === tab
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium transition cursor-pointer ${isSelected
                    ? "bg-[var(--color-primary)] text-white shadow-2xs"
                    : "text-slate-600 hover:text-slate-900"
                    }`}
                >
                  {tab === "ALL" ? "All Agents" : tab === "ACTIVE" ? "Active" : "Disabled"}
                </button>
              )
            })}
          </div>
        </div>

        {/* Full-Width Desktop Data Table */}
        <div className="w-full overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-20 text-slate-500">
              <Loader2 className="h-7 w-7 animate-spin text-[var(--color-primary)]" />
              <p className="mt-2.5 text-sm">Loading voice agents...</p>
            </div>
          ) : filteredAgents.length === 0 ? (
            <div className="flex flex-col items-center justify-center px-6 py-16 text-center">
              <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-2.5">
                <img
                  src="/taskbot.png"
                  alt="No Agents"
                  className="h-full w-full object-contain"
                />
              </div>
              <h3 className="text-base font-semibold text-slate-900">
                {agents.length === 0 ? "No voice agents configured yet" : "No matching agents"}
              </h3>
              <p className="mt-1 max-w-md text-sm text-slate-500">
                {agents.length === 0
                  ? "Create your first AI calling agent with a custom greeting and Hinglish or English persona."
                  : "Try clearing your search filter or switching the status tab."}
              </p>
              {agents.length === 0 && (
                <button
                  type="button"
                  onClick={openCreateModal}
                  className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-white hover:bg-[var(--color-primary-dark)] cursor-pointer"
                >
                  <Plus className="h-4 w-4" />
                  Create First Agent
                </button>
              )}
            </div>
          ) : (
            <table className="w-full table-fixed border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  <th className="w-[26%] px-5 py-3.5">Agent</th>
                  <th className="w-[12%] px-4 py-3.5">Language</th>
                  <th className="w-[24%] px-4 py-3.5">Voice & Model</th>
                  <th className="w-[14%] px-4 py-3.5">Created By</th>
                  <th className="w-[10%] px-4 py-3.5">Status</th>
                  <th className="w-[14%] px-5 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {filteredAgents.map((agent) => (
                  <tr
                    key={agent.id}
                    className="transition hover:bg-[var(--color-primary-lighter)]/35"
                  >
                    {/* Agent Name + Greeting */}
                    <td className="px-5 py-4 align-top">
                      <div className="flex items-start gap-3">
                        <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                          <img
                            src="/taskbot.png"
                            alt={agent.name}
                            className="h-full w-full object-contain"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-semibold text-slate-900">
                            {agent.name}
                          </p>
                          <p className="mt-0.5 line-clamp-2 text-xs text-slate-500">
                            {agent.greetingMessage || "Default system greeting"}
                          </p>
                        </div>
                      </div>
                    </td>

                    {/* Language */}
                    <td className="px-4 py-4 align-top">
                      <span className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-700 capitalize">
                        <Globe className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                        {agent.language}
                      </span>
                    </td>

                    {/* Voice & Model */}
                    <td className="px-4 py-4 align-top">
                      <div className="space-y-1">
                        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-800">
                          <Volume2 className="h-3.5 w-3.5 shrink-0 text-[var(--color-primary)]" />
                          <span className="truncate">{getVoiceDisplay(agent.ttsVoiceId)}</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-slate-500">
                          <Cpu className="h-3.5 w-3.5 shrink-0 text-slate-400" />
                          <span className="truncate font-mono text-[11px]">{agent.llmModel}</span>
                        </div>
                        {agent.maxCallDurationSec ? (
                          <div className="flex items-center gap-1.5 text-xs text-amber-700">
                            <Timer className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">Auto-cut at {agent.maxCallDurationSec}s</span>
                          </div>
                        ) : null}
                        {agent.transferNumber ? (
                          <div className="flex items-center gap-1.5 text-xs text-emerald-700">
                            <PhoneForwarded className="h-3.5 w-3.5 shrink-0" />
                            <span className="truncate">
                              Transfer {agent.transferNumber}
                              {agent.transferAfterSec ? ` after ${agent.transferAfterSec}s` : " (on request)"}
                            </span>
                          </div>
                        ) : null}
                      </div>
                    </td>

                    {/* Created By */}
                    <td className="px-4 py-4 align-top text-xs text-slate-600">
                      <p className="truncate font-medium text-slate-700">
                        {agent.createdByAdminName || "Admin"}
                      </p>
                      <p className="mt-0.5 text-[11px] text-slate-400">
                        {new Date(agent.createdAt).toLocaleDateString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                    </td>

                    {/* Status */}
                    <td className="px-4 py-4 align-top">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${agent.isActive
                          ? "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200"
                          : "bg-slate-100 text-slate-600 ring-1 ring-slate-200"
                          }`}
                      >
                        <span
                          className={`h-1.5 w-1.5 rounded-full ${agent.isActive ? "bg-emerald-500" : "bg-slate-400"
                            }`}
                        />
                        {agent.isActive ? "Active" : "Disabled"}
                      </span>
                    </td>

                    {/* Actions */}
                    <td className="px-5 py-4 align-top text-right">
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <Link
                          href={`/outreach/calling/agents/edit/${agent.id}`}
                          type="button"
                          //onClick={() => openEditModal(agent)}
                          title="Edit agent"
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] cursor-pointer"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Link>

                        <button
                          type="button"
                          disabled={togglingId === agent.id}
                          onClick={() => handleToggleStatus(agent)}
                          title={agent.isActive ? "Disable agent" : "Enable agent"}
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-[var(--color-primary-light)] hover:bg-[var(--color-primary-lighter)] hover:text-[var(--color-primary)] disabled:opacity-50 cursor-pointer"
                        >
                          {togglingId === agent.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Power className="h-3.5 w-3.5" />
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => setDeleteTarget(agent)}
                          title="Delete agent"
                          className="rounded-lg border border-slate-200 bg-white p-2 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* ===================================================================== */}
      {/* CREATE / EDIT AGENT DIALOG                                            */}
      {/* ===================================================================== */}
      {isFormOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          onClick={closeFormModal}
        >
          <div
            className="w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Dialog Header */}
            <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-6 py-4">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-primary-light)] bg-[var(--color-primary-lighter)] p-1.5">
                  <img
                    src="/taskbot.png"
                    alt="Agent"
                    className="h-full w-full object-contain"
                  />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900">
                    {editingAgent ? `Edit Agent · ${editingAgent.name}` : "Create Voice Agent"}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Configure voice, conversation language, greeting, and telecalling rules
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={closeFormModal}
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-200/70 hover:text-slate-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Dialog Body */}
            <form onSubmit={handleSaveAgent} className="max-h-[82vh] overflow-y-auto px-6 py-5 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Agent Name <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="e.g. Priya — Real Estate Advisor"
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Conversation Language
                  </label>
                  <select
                    value={form.language}
                    onChange={(e) => setForm({ ...form, language: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                  >
                    <option value="hinglish">Hinglish (Natural Conversational)</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    TTS Voice Profile
                  </label>
                  <select
                    value={form.ttsVoiceId}
                    onChange={(e) => setForm({ ...form, ttsVoiceId: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                  >
                    {sortedVoices.length === 0 ? (
                      <option value="">Loading voices...</option>
                    ) : (
                      sortedVoices.map((v) => (
                        <option key={v.id} value={v.id}>
                          {v.name} ({v.language} · {v.model})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                    LLM Conversation Model
                  </label>
                  <select
                    value={form.llmModel}
                    onChange={(e) => setForm({ ...form, llmModel: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                  >
                    <option value="sarvam-105b-conversations">Sarvam 105B Conversations</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Opening Greeting (Spoken immediately when call connects)
                </label>
                <input
                  type="text"
                  value={form.greetingMessage || ""}
                  onChange={(e) => setForm({ ...form, greetingMessage: e.target.value })}
                  placeholder="Namaste! Main Priya bol rahi hoon, kya aap se 2 minute baat ho sakti hai?"
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                />
              </div>

              <div>
                <div className="mb-1.5 flex items-center justify-between">
                  <label className="text-xs font-semibold text-slate-700">
                    System Prompt & Telecalling Instructions <span className="text-red-500">*</span>
                  </label>
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[var(--color-primary)]">
                    <Sparkles className="h-3 w-3" />
                    Keep responses 1–2 sentences for natural voice pacing
                  </span>
                </div>
                <textarea
                  rows={5}
                  required
                  value={form.systemPrompt}
                  onChange={(e) => setForm({ ...form, systemPrompt: e.target.value })}
                  placeholder="You are Priya, a polite real estate advisor speaking natural conversational Hinglish. Ask about their preferred budget and locality in Jaipur, and keep every reply short (1-2 sentences)."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder-slate-400 focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-lighter)] focus:outline-none"
                />
                <p className="mt-1.5 text-[11px] text-slate-500">
                  Describe the persona and script here. To end or transfer calls, use <strong>Call Actions</strong> below — no special codes needed.
                </p>
              </div>

              {/* Call Actions */}
              <div>
                <h4 className="mb-2 text-xs font-semibold text-slate-800">Call Actions</h4>
                <div className="space-y-3">
                  {/* End call */}
                  <div className={`rounded-xl border p-4 transition ${endOn ? "border-[var(--color-primary-light)] bg-white" : "border-slate-200 bg-slate-50/60"}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-600">
                        <PhoneOff className="h-4 w-4" />
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">End call</p>
                        <p className="text-xs text-slate-500">Agent says goodbye, then hangs up.</p>
                      </div>
                      <Toggle on={endOn} onChange={setEndOn} label="Enable end call" />
                    </div>
                    {endOn && (
                      <div className="mt-3.5 grid grid-cols-1 gap-3.5 border-t border-slate-100 pt-3.5 sm:grid-cols-3">
                        <div className="sm:col-span-2">
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">When should the agent end the call?</label>
                          <textarea
                            rows={2}
                            value={endWhen}
                            onChange={(e) => setEndWhen(e.target.value)}
                            placeholder="e.g. the customer is not interested, asks to stop calling, or the booking is confirmed"
                            className={inputCls}
                          />
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">Hang up after (sec)</label>
                          <input
                            type="number"
                            min={10}
                            value={form.maxCallDurationSec ?? ""}
                            onChange={(e) => setForm({ ...form, maxCallDurationSec: e.target.value })}
                            placeholder="e.g. 300"
                            className={inputCls}
                          />
                          <p className="mt-1 text-[11px] text-slate-500">Hard time limit. Optional.</p>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Transfer call */}
                  <div className={`rounded-xl border p-4 transition ${transferOn ? "border-[var(--color-primary-light)] bg-white" : "border-slate-200 bg-slate-50/60"}`}>
                    <div className="flex items-center gap-3">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600">
                        <PhoneForwarded className="h-4 w-4" />
                      </span>
                      <div className="flex-1">
                        <p className="text-sm font-semibold text-slate-900">Transfer to a human</p>
                        <p className="text-xs text-slate-500">Agent connects the caller to your team member.</p>
                      </div>
                      <Toggle on={transferOn} onChange={setTransferOn} label="Enable transfer" />
                    </div>
                    {transferOn && (
                      <div className="mt-3.5 space-y-3.5 border-t border-slate-100 pt-3.5">
                        <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
                          <div className="sm:col-span-2">
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">
                              Transfer to number <span className="text-red-500">*</span>
                            </label>
                            <input
                              type="tel"
                              value={form.transferNumber ?? ""}
                              onChange={(e) => setForm({ ...form, transferNumber: e.target.value })}
                              placeholder="+919876543210 (with country code)"
                              className={inputCls}
                            />
                          </div>
                          <div>
                            <label className="mb-1.5 block text-xs font-semibold text-slate-700">Auto-transfer after (sec)</label>
                            <input
                              type="number"
                              min={5}
                              value={form.transferAfterSec ?? ""}
                              onChange={(e) => setForm({ ...form, transferAfterSec: e.target.value })}
                              placeholder="optional"
                              className={inputCls}
                            />
                          </div>
                        </div>
                        <div>
                          <label className="mb-1.5 block text-xs font-semibold text-slate-700">When should the agent transfer?</label>
                          <textarea
                            rows={2}
                            value={transferWhen}
                            onChange={(e) => setTransferWhen(e.target.value)}
                            placeholder="e.g. the customer asks for a human, wants to negotiate price, or wants to book a site visit"
                            className={inputCls}
                          />
                          <p className="mt-1 text-[11px] text-slate-500">
                            If left empty, the agent still transfers when the caller asks for a human. Auto-transfer forces a transfer after the time set, whatever the conversation.
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Dialog Footer */}
              <div className="flex items-center justify-end gap-2.5 border-t border-slate-200 pt-4">
                <button
                  type="button"
                  onClick={closeFormModal}
                  disabled={saving}
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-lg bg-[var(--color-primary)] px-5 py-2 text-sm font-medium text-white shadow-2xs transition hover:bg-[var(--color-primary-dark)] active:bg-[var(--color-primary-darker)] disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  {editingAgent ? "Save Changes" : "Create Agent"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ===================================================================== */}
      {/* DELETE CONFIRMATION DIALOG                                            */}
      {/* ===================================================================== */}
      {deleteTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[1px]"
          onClick={() => !deleting && setDeleteTarget(null)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start gap-3.5">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600 ring-1 ring-red-200">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  Delete Voice Agent
                </h3>
                <p className="mt-1 text-sm text-slate-600">
                  Are you sure you want to delete{" "}
                  <span className="font-semibold text-slate-900">{deleteTarget.name}</span>?
                  Past call logs will remain intact, but this agent can no longer be used for new calls.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-medium text-white hover:bg-red-700 disabled:opacity-60 cursor-pointer"
              >
                {deleting && <Loader2 className="h-4 w-4 animate-spin" />}
                Delete Agent
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}