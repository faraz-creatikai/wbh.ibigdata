import { API_ROUTES } from "@/constants/ApiRoute"
import { ApiResult, ApifyConfigItem, ApifyConfigPayload, ApifyTestData } from "./apify.interface"

async function request<T>(url: string, method: string, body?: unknown): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      ...(body !== undefined && { body: JSON.stringify(body) }),
    })
    const json = await response.json().catch(() => null)
    if (!response.ok) {
      return { success: false, message: json?.message || `Request failed (${response.status})` }
    }
    return { success: true, data: json?.data, message: json?.message }
  } catch (error: any) {
    console.error("APIFY API ERROR:", error)
    return { success: false, message: error?.message || "Network error" }
  }
}

export const getApifyConfigs = () =>
  request<ApifyConfigItem[]>(API_ROUTES.APIFY.BASE, "GET")

export const getApifyConfigById = (id: string) =>
  request<ApifyConfigItem>(API_ROUTES.APIFY.BY_ID(id), "GET")

export const createApifyConfig = (payload: ApifyConfigPayload) =>
  request<ApifyConfigItem>(API_ROUTES.APIFY.BASE, "POST", payload)

export const updateApifyConfig = (id: string, payload: ApifyConfigPayload) =>
  request<ApifyConfigItem>(API_ROUTES.APIFY.BY_ID(id), "PUT", payload)

export const setDefaultApifyConfig = (id: string) =>
  request<ApifyConfigItem>(API_ROUTES.APIFY.SET_DEFAULT(id), "PATCH")

export const deleteApifyConfig = (id: string) =>
  request<undefined>(API_ROUTES.APIFY.BY_ID(id), "DELETE")

export const testApifyConfig = (id: string) =>
  request<ApifyTestData>(API_ROUTES.APIFY.TEST(id), "POST")