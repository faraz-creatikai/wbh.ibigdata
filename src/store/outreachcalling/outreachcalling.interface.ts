export interface ApiResult<T = undefined> {
  success: boolean
  data?: T
  message?: string
}

export interface OutreachVoice {
  id: string
  name: string
  language: string
  model: string
}

export type OutreachAgentLanguage = "hinglish" | "en" | string

export interface OutreachVoiceAgent {
  id: string
  tenantId: string
  createdByAdminId: string
  createdByAdminName: string | null
  name: string
  language: OutreachAgentLanguage
  ttsVoiceId: string
  llmModel: string
  greetingMessage: string | null
  systemPrompt: string
  maxDurationSec: number
  // call control (null = off)
  maxCallDurationSec: number | null
  transferNumber: string | null
  transferAfterSec: number | null
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateOutreachAgentPayload {
  name: string
  language?: OutreachAgentLanguage
  ttsVoiceId?: string
  llmModel?: string
  greetingMessage?: string | null
  systemPrompt: string
  // call control: send null/"" to turn off
  maxCallDurationSec?: number | string | null
  transferNumber?: string | null
  transferAfterSec?: number | string | null
}

export interface UpdateOutreachAgentPayload {
  name?: string
  language?: OutreachAgentLanguage
  ttsVoiceId?: string
  llmModel?: string
  greetingMessage?: string | null
  systemPrompt?: string
  isActive?: boolean
  maxCallDurationSec?: number | string | null
  transferNumber?: string | null
  transferAfterSec?: number | string | null
}

export type OutreachCallMode = "AI" | "MANUAL" | "WEB_TEST"

export type OutreachCallStatus =
  | "QUEUED"
  | "IN_PROGRESS"
  | "COMPLETED"
  | "FAILED"
  | "NO_ANSWER"

export interface OutreachTranscriptTurn {
  role: "user" | "assistant"
  text: string
  ts: string
}

export interface OutreachCallLog {
  id: string
  tenantId: string
  initiatedByAdminId: string
  initiatedByAdminName: string | null
  externalCustomerId: string | null
  recipientName: string | null
  recipientPhone: string
  agentId: string | null
  agent?: {
    id: string
    name: string
    ttsVoiceId?: string
    language?: string
    llmModel?: string
    maxCallDurationSec?: number | null
    transferNumber?: string | null
    transferAfterSec?: number | null
  } | null
  mode: OutreachCallMode
  status: OutreachCallStatus
  batchId: string | null
  batchName: string | null
  durationSec: number | null
  transcript: OutreachTranscriptTurn[] | null
  summary?: string | null
  recordingUrl?: string | null
  // how the call ended, e.g. "Transferred to +91... (auto after 60s)", "Auto-cut: max call duration 300s reached", "Ended by script"
  notes?: string | null
  estimatedCostInr: number | null
  createdAt: string
  updatedAt: string
}

export interface StartOutreachCallPayload {
  customerId?: string
  recipientName?: string
  recipientPhone?: string
  agentId?: string
  mode?: OutreachCallMode
  batchId?: string
  batchName?: string
}

export interface StartOutreachCallResponse {
  data: OutreachCallLog
  wsUrl: string
}

export interface ListOutreachCallsParams {
  customerId?: string
  batchId?: string
  status?: OutreachCallStatus
  limit?: number
}
export type OutreachEndKind = "transferred" | "cut" | "script" | null

export const getEndKind = (notes?: string | null): OutreachEndKind => {
  if (!notes) return null
  if (/^transferred/i.test(notes)) return "transferred"
  if (/^auto-cut/i.test(notes)) return "cut"
  if (/ended by script/i.test(notes)) return "script"
  return null
}