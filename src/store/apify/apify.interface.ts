export interface ApifyConfigItem {
  id: string
  adminId: string
  name: string
  tokenLast4: string
  facebookActorId: string
  instagramActorId: string
  linkedinActorId: string
  isActive: boolean
  isDefault: boolean
  lastUsedAt: string | null
  createdAt: string
  updatedAt: string
}


export interface ApifyConfigPayload {
  name?: string
  apiToken?: string // only sent when creating or replacing the token
  facebookActorId?: string
  instagramActorId?: string
  linkedinActorId?: string
  isActive?: boolean
  isDefault?: boolean
}

export interface ApiResult<T = undefined> {
  success: boolean
  data?: T
  message?: string
}

export interface ApifyTestData {
  username: string | null
}