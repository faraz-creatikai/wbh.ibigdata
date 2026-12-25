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
  leadFields?: string[] | null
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







// ============================================================================
// APPEND THIS TO THE BOTTOM OF outreachcalling.interface.ts
// ============================================================================

// ---------- Call webhook (follow-up messages after a call) ----------
export type WebhookOutcome =
  | "NO_ANSWER"
  | "NO_CONVERSATION"
  | "CONVERSATION"
  | "INTERESTED"
  | "CALLBACK"
  | "NOT_INTERESTED"

export type WebhookChannel = "whatsapp_baileys" | "whatsapp_meta" | "email"

export interface WebhookTemplateRef {
  id: string
  name: string
  status: string
}

export interface OutreachWebhookRule {
  id?: string
  outcome: WebhookOutcome
  whatsappBaileysTemplateId: string | null
  whatsappMetaTemplateId: string | null
  emailTemplateId: string | null
  whatsappBaileysTemplate?: WebhookTemplateRef | null
  whatsappMetaTemplate?: WebhookTemplateRef | null
  emailTemplate?: WebhookTemplateRef | null
}

export interface OutreachWebhookSetting {
  id?: string
  adminId: string
  isEnabled: boolean
  whatsappBaileysEnabled: boolean
  whatsappMetaEnabled: boolean
  emailEnabled: boolean
  useAi: boolean
  minDurationSec: number
  minCallerTurns: number
  rules: OutreachWebhookRule[]
}

export interface SaveOutreachWebhookSettingsPayload {
  isEnabled: boolean
  whatsappBaileysEnabled: boolean
  whatsappMetaEnabled: boolean
  emailEnabled: boolean
  useAi: boolean
  minDurationSec: number
  minCallerTurns: number
  rules: {
    outcome: WebhookOutcome
    whatsappBaileysTemplateId: string | null
    whatsappMetaTemplateId: string | null
    emailTemplateId: string | null
  }[]
}

export interface OutreachWebhookLog {
  id: string
  adminId: string
  callId: string
  customerId: string | null
  channel: WebhookChannel
  outcome: WebhookOutcome
  provider: string | null
  status: "processing" | "sent" | "failed"
  error: string | null
  aiUsed: boolean
  createdAt: string
  updatedAt: string
}

// Template shown in the pickers (from your existing templates API)
export interface WebhookTemplate {
  id: string
  name: string
  type: string // "whatsapp" | "email"
  status: string
  subject?: string | null
  body?: string | null
  // WhatsApp only: Meta review status of this template (APPROVED | PENDING | REJECTED | ... | NOT_SUBMITTED)
  metaStatus?: string | null
}






// ---------- Incoming call forwarding ----------
export interface OutreachIncomingNumber {
  id: string
  name: string
  number: string // +E.164
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface CreateOutreachIncomingNumberPayload {
  name: string
  number: string
  isActive?: boolean
}

export interface UpdateOutreachIncomingNumberPayload {
  name?: string
  number?: string
  isActive?: boolean
}

export type OutreachIncomingOutcome =
  | "RINGING"
  | "ANSWERED"
  | "NOT_ANSWERED"
  | "REJECTED"
  | "DROPPED"

export interface OutreachIncomingCallLog {
  id: string
  fromNumber: string
  callerName: string | null
  externalCustomerId: string | null
  forwardedToName: string | null
  forwardedToNumber: string | null
  outcome: OutreachIncomingOutcome
  dialStatus: string | null
  hangupCause: string | null
  durationSec: number | null
  createdAt: string
}


// =====================================================================================
// TENANT UI: store/outreachcalling/outreachcalling.interface.ts  -  ADD at the bottom
// =====================================================================================
export interface OutreachCostByTool {
    llm: number
    tts: number
    stt: number
    telephony: number
    other: number
}

// A call row from the report: the normal call log + cost split + number of transcript turns
export type OutreachReportCall = OutreachCallLog & {
    turnCount: number
    costBreakdown?: { llm?: number; tts?: number; stt?: number } | null
    telephonyCostInr?: number | null
}

export interface OutreachReportDay {
    date: string
    calls: number
    answered: number
    notAnswered: number
    talkSeconds: number
    billableMinutes: number
    cost: number
    byTool: OutreachCostByTool
}

export interface OutreachReportHour {
    hour: number
    label: string
    attempts: number
    answered: number
    pickupRate: number
}

export interface OutreachReportCount {
    name: string
    count: number
    cost: number
}

export interface OutreachCallReportResponse {
    success: boolean
    message?: string
    summary: {
        totalCalls: number
        answered: number
        notAnswered: number
        inProgress: number
        talkSeconds: number
        billableMinutes: number
        totalCostInr: number
        longestCallSeconds: number
        pickupRate: number
        avgCallSeconds: number
        avgCostPerAnsweredCall: number
        costPerMinute: number
    }
    cost: { byTool: OutreachCostByTool; telephonyTracked: boolean }
    daily: OutreachReportDay[]
    hourly: OutreachReportHour[]
    breakdowns: {
        status: OutreachReportCount[]
        mode: OutreachReportCount[]
        agents: OutreachReportCount[]
        endReasons: OutreachReportCount[]
    }
    calls: OutreachReportCall[]
    pagination: { page: number; limit: number; total: number; totalPages: number; hasPrev: boolean; hasNext: boolean }
    meta: { generatedAt: string; summaryTruncated: boolean; rowCap: number; startDate: string; endDate: string }
}

// ---------- Usage and credits ----------
export type OutreachToolKey = "llm" | "tts" | "stt" | "telephony"
export type OutreachBalanceProvider = "sarvam" | "bakbak"

export interface OutreachUsageTool {
    key: OutreachToolKey
    label: string
    costInr: number
    usage: Record<string, number>
}

export interface OutreachUsageAccount {
    source: "provider_api" | "calculated" | "unavailable"
    remaining: number | null
    currency: string
    topUpUrl: string
    error?: string
    startingBalance?: number
    spentSinceRecorded?: number
    recordedAt?: string
    asOf?: string
    remainingInrApprox?: number
}

export interface OutreachUsageReport {
    period: { startDate: string; endDate: string }
    tools: OutreachUsageTool[]
    totalCostInr: number
    calls: { total: number }
    accounts: Record<OutreachBalanceProvider | "plivo", OutreachUsageAccount>
    daily: ({ date: string; calls: number } & Record<OutreachToolKey, number>)[]
}