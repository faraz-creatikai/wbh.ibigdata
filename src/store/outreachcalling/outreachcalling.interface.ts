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
}

export interface UpdateOutreachAgentPayload {
  name?: string
  language?: OutreachAgentLanguage
  ttsVoiceId?: string
  llmModel?: string
  greetingMessage?: string | null
  systemPrompt?: string
  isActive?: boolean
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
  } | null
  mode: OutreachCallMode
  status: OutreachCallStatus
  batchId: string | null
  batchName: string | null
  durationSec: number | null
  transcript: OutreachTranscriptTurn[] | null
  summary?: string | null
  recordingUrl?: string | null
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