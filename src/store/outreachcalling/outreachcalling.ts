import { API_ROUTES } from "@/constants/ApiRoute"
import {
  ApiResult,
  CreateOutreachAgentPayload,
  CreateOutreachIncomingNumberPayload,
  ListOutreachCallsParams,
  OutreachBalanceProvider,
  OutreachUsageReport,
  OutreachCallLog,
  OutreachCallReportResponse,
  OutreachIncomingCallLog,
  OutreachIncomingNumber,
  OutreachVoice,
  OutreachVoiceAgent,
  OutreachWebhookLog,
  OutreachWebhookSetting,
  SaveOutreachWebhookSettingsPayload,
  StartOutreachCallPayload,
  StartOutreachCallResponse,
  UpdateOutreachAgentPayload,
  UpdateOutreachIncomingNumberPayload,
  WebhookTemplate,
} from "./outreachcalling.interface"

async function request<T>(
  url: string,
  method: string,
  body?: unknown
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...(body !== undefined && { body: JSON.stringify(body) }),
    })
    const json = await response.json().catch(() => null)
    if (!response.ok) {
      return {
        success: false,
        message: json?.message || `Request failed (${response.status})`,
      }
    }
    return { success: true, data: json?.data, message: json?.message }
  } catch (error: any) {
    console.error("OUTREACH CALLING API ERROR:", error)
    return { success: false, message: error?.message || "Network error" }
  }
}

// ============================================================================
// VOICES
// ============================================================================
export const getOutreachVoices = () =>
  request<OutreachVoice[]>(API_ROUTES.OUTREACHCALLING.VOICES, "GET")

// ============================================================================
// VOICE AGENTS CRUD
// ============================================================================
export const getOutreachAgents = (activeOnly?: boolean) => {
  const params = activeOnly ? "activeOnly=true" : undefined
  return request<OutreachVoiceAgent[]>(
    API_ROUTES.OUTREACHCALLING.AGENTS.LIST(params),
    "GET"
  )
}

export const createOutreachAgent = (payload: CreateOutreachAgentPayload) =>
  request<OutreachVoiceAgent>(
    API_ROUTES.OUTREACHCALLING.AGENTS.BASE,
    "POST",
    payload
  )

export const updateOutreachAgent = (
  id: string,
  payload: UpdateOutreachAgentPayload
) =>
  request<OutreachVoiceAgent>(
    API_ROUTES.OUTREACHCALLING.AGENTS.BY_ID(id),
    "PATCH",
    payload
  )

export const deleteOutreachAgent = (id: string) =>
  request<undefined>(API_ROUTES.OUTREACHCALLING.AGENTS.BY_ID(id), "DELETE")

// ============================================================================
// CALLS & LOGS
// ============================================================================
export const startOutreachCall = async (
  payload: StartOutreachCallPayload
): Promise<ApiResult<StartOutreachCallResponse>> => {
  try {
    const response = await fetch(API_ROUTES.OUTREACHCALLING.CALLS.START, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(payload),
    })
    const json = await response.json().catch(() => null)
    if (!response.ok) {
      return {
        success: false,
        message: json?.message || `Request failed (${response.status})`,
      }
    }
    return {
      success: true,
      data: {
        data: json.data,
        wsUrl: json.wsUrl,
      },
      message: json?.message,
    }
  } catch (error: any) {
    console.error("OUTREACH START CALL ERROR:", error)
    return { success: false, message: error?.message || "Network error" }
  }
}

export const getOutreachCalls = (filters?: ListOutreachCallsParams) => {
  const search = new URLSearchParams()
  if (filters?.customerId) search.set("customerId", filters.customerId)
  if (filters?.batchId) search.set("batchId", filters.batchId)
  if (filters?.status) search.set("status", filters.status)
  if (filters?.limit) search.set("limit", String(filters.limit))

  const qs = search.toString()
  return request<OutreachCallLog[]>(
    API_ROUTES.OUTREACHCALLING.CALLS.LIST(qs || undefined),
    "GET"
  )
}

export const getOutreachCallReport = async (params?: {
  page?: number
  limit?: number
  startDate?: string
  endDate?: string
  status?: string
  sortOrder?: "asc" | "desc"
  agentId?: string
  mode?: string
  search?: string
}): Promise<OutreachCallReportResponse> => {
  try {
    const search = new URLSearchParams()
    if (params?.page) search.set("page", String(params.page))
    if (params?.limit) search.set("limit", String(params.limit))
    if (params?.startDate) search.set("startDate", params.startDate)
    if (params?.endDate) search.set("endDate", params.endDate)
    if (params?.status) search.set("status", params.status)
    if (params?.sortOrder) search.set("sortOrder", params.sortOrder)
    if (params?.agentId) search.set("agentId", params.agentId)
    if (params?.mode) search.set("mode", params.mode)
    if (params?.search) search.set("search", params.search)

    const qs = search.toString()
    const response = await fetch(
      API_ROUTES.OUTREACHCALLING.CALLS.REPORT(qs || undefined),
      {
        method: "GET",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
      }
    )
    const json = await response.json().catch(() => null)
    if (!response.ok || !json) {
      return {
        success: false,
        message: json?.message || `Failed to load call report (${response.status})`,
      } as OutreachCallReportResponse
    }
    return json as OutreachCallReportResponse
  } catch (error: any) {
    console.error("OUTREACH CALL REPORT ERROR:", error)
    return {
      success: false,
      message: error?.message || "Failed to load call report",
    } as OutreachCallReportResponse
  }
}

export const getOutreachCallById = (id: string) =>
  request<OutreachCallLog>(API_ROUTES.OUTREACHCALLING.CALLS.BY_ID(id), "GET")


//webhook 

// ============================================================================
// CALL WEBHOOK (follow-up messages after a call)
// ============================================================================
export const getOutreachWebhookSettings = () =>
  request<OutreachWebhookSetting>(API_ROUTES.OUTREACHCALLING.WEBHOOK.SETTINGS, "GET")

export const saveOutreachWebhookSettings = (
  payload: SaveOutreachWebhookSettingsPayload
) =>
  request<OutreachWebhookSetting>(
    API_ROUTES.OUTREACHCALLING.WEBHOOK.SETTINGS,
    "PUT",
    payload
  )

export const getOutreachWebhookLogs = (limit = 100) =>
  request<OutreachWebhookLog[]>(
    API_ROUTES.OUTREACHCALLING.WEBHOOK.LOGS(`limit=${limit}`),
    "GET"
  )

// Templates for the webhook pickers: the same two lists your Templates page uses
// (API_ROUTES.MASTERS.MAIL.GET_ALL and API_ROUTES.MASTERS.WHATSAPP.GET_ALL).
// The backend paginates (default 10), so a high limit is added unless the route already has one.
const withLimit = (url: string) =>
  /[?&]limit=/.test(url) ? url : `${url}${url.includes("?") ? "&" : "?"}limit=500`

const loadTemplateList = async (url: string, kind: "email" | "whatsapp"): Promise<WebhookTemplate[]> => {
  const response = await fetch(withLimit(url), {
    method: "GET",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
  })
  if (!response.ok) throw new Error(`Could not load ${kind} templates (${response.status})`)
  const json = await response.json().catch(() => null)
  const rows: any[] = Array.isArray(json?.data) ? json.data : []
  return rows.map((t) => ({
    id: String(t._id ?? t.id),
    name: t.name || "Untitled",
    type: kind,
    status: t.status || "",
    subject: t.subject ?? null,
    body: t.body ?? null,
  }))
}

// Meta review status by Meta template name (same source as your Meta templates page).
// Fails soft: if Meta is not connected, every WhatsApp template is simply "NOT_SUBMITTED".
const loadMetaStatuses = async (): Promise<Map<string, string>> => {
  try {
    const response = await fetch(API_ROUTES.SOCIALMEDIA.WHATSAPP.GET_META_TEMPLATES, { credentials: "include" })
    const json = await response.json().catch(() => null)
    const list: any[] = Array.isArray(json?.metaTemplates) ? json.metaTemplates : []
    return new Map(list.map((m) => [String(m.name), String(m.status)]))
  } catch {
    return new Map()
  }
}

// Same rule your backend uses to turn a CRM template name into its Meta name
const toMetaName = (name: string) => name.toLowerCase().replace(/[^a-z0-9_]/g, "_")

export const getWebhookTemplates = async (): Promise<ApiResult<WebhookTemplate[]>> => {
  try {
    const [mail, whatsapp, metaStatuses] = await Promise.all([
      loadTemplateList(API_ROUTES.MASTERS.MAIL.GET_ALL, "email"),
      loadTemplateList(API_ROUTES.MASTERS.WHATSAPP.GET_ALL, "whatsapp"),
      loadMetaStatuses(),
    ])
    const withMeta = whatsapp.map((t) => ({
      ...t,
      metaStatus: metaStatuses.get(toMetaName(t.name)) || "NOT_SUBMITTED",
    }))
    return { success: true, data: [...mail, ...withMeta] }
  } catch (error: any) {
    return { success: false, message: error?.message || "Could not load templates" }
  }
}









// ============================================================================
// INCOMING CALL FORWARDING
// ============================================================================
export const getOutreachIncomingNumbers = () =>
  request<OutreachIncomingNumber[]>(API_ROUTES.OUTREACHCALLING.INCOMING_FORWARD.BASE, "GET")

export const createOutreachIncomingNumber = (payload: CreateOutreachIncomingNumberPayload) =>
  request<OutreachIncomingNumber>(API_ROUTES.OUTREACHCALLING.INCOMING_FORWARD.BASE, "POST", payload)

export const updateOutreachIncomingNumber = (
  id: string,
  payload: UpdateOutreachIncomingNumberPayload
) =>
  request<OutreachIncomingNumber>(
    API_ROUTES.OUTREACHCALLING.INCOMING_FORWARD.BY_ID(id),
    "PATCH",
    payload
  )

export const deleteOutreachIncomingNumber = (id: string) =>
  request<undefined>(API_ROUTES.OUTREACHCALLING.INCOMING_FORWARD.BY_ID(id), "DELETE")

export const getOutreachIncomingLogs = (limit = 50) =>
  request<OutreachIncomingCallLog[]>(
    API_ROUTES.OUTREACHCALLING.INCOMING_FORWARD.LOGS(`limit=${limit}`),
    "GET"
  )

// ============================================================================
// USAGE AND CREDITS
// ============================================================================
// The report is not wrapped in "data", so request() cannot be used here
export const getOutreachUsage = async (params: {
  startDate: string
  endDate: string
}): Promise<ApiResult<OutreachUsageReport>> => {
  try {
    const response = await fetch(
      API_ROUTES.OUTREACHCALLING.USAGE.REPORT(new URLSearchParams(params).toString()),
      { credentials: "include" }
    )
    const json = await response.json().catch(() => null)
    if (!response.ok || !json) {
      return { success: false, message: json?.message || `Could not load usage (${response.status})` }
    }
    return { success: true, data: json as OutreachUsageReport }
  } catch (error: any) {
    return { success: false, message: error?.message || "Network error" }
  }
}

export const saveOutreachBalance = (payload: {
  provider: OutreachBalanceProvider
  balanceInr: number
}) => request<unknown>(API_ROUTES.OUTREACHCALLING.USAGE.BALANCE, "POST", payload)