import { API_ROUTES } from "@/constants/ApiRoute"
import {
  ApiResult,
  CreateOutreachAgentPayload,
  ListOutreachCallsParams,
  OutreachCallLog,
  OutreachVoice,
  OutreachVoiceAgent,
  StartOutreachCallPayload,
  StartOutreachCallResponse,
  UpdateOutreachAgentPayload,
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

export const getOutreachCallById = (id: string) =>
  request<OutreachCallLog>(API_ROUTES.OUTREACHCALLING.CALLS.BY_ID(id), "GET")