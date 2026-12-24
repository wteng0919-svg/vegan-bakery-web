import { ServiceError, isServiceError } from './errors'
import { httpRequest, type RequestOptions } from './http'
import { STORAGE_KEYS, readStorage, removeStorage, writeStorage } from './storage'

export interface GuestSession {
  customerId: string
  token: string
  tokenType: string
  expiresAt: string
}

const EXPIRY_SKEW_MS = 30_000

function isUsable(session: GuestSession | null): session is GuestSession {
  if (!session || typeof session.token !== 'string' || !session.token) return false
  const expiresAt = Date.parse(session.expiresAt)
  if (Number.isNaN(expiresAt)) return false
  return expiresAt > Date.now() + EXPIRY_SKEW_MS
}

function isStoredSession(value: unknown): value is GuestSession {
  if (!value || typeof value !== 'object') return false
  const candidate = value as Partial<GuestSession>
  return (
    typeof candidate.customerId === 'string' &&
    typeof candidate.token === 'string' &&
    candidate.token.length > 0 &&
    typeof candidate.expiresAt === 'string'
  )
}

function loadStoredSession(): GuestSession | null {
  const stored = readStorage<unknown>(STORAGE_KEYS.guestSession)
  return isStoredSession(stored) ? stored : null
}

let session: GuestSession | null = loadStoredSession()
let inflight: Promise<GuestSession> | null = null

async function createGuestSession(): Promise<GuestSession> {
  const response = await httpRequest<GuestSession>('/auth/guest', { method: 'POST' })
  if (!response || typeof response.token !== 'string' || !response.token) {
    throw new ServiceError('UNKNOWN', '访客身份初始化失败，请稍后再试')
  }
  const next: GuestSession = {
    customerId: typeof response.customerId === 'string' ? response.customerId : '',
    token: response.token,
    tokenType: typeof response.tokenType === 'string' ? response.tokenType : 'Bearer',
    expiresAt: typeof response.expiresAt === 'string' ? response.expiresAt : '',
  }
  if (!isUsable(next)) {
    throw new ServiceError('UNKNOWN', '访客身份初始化失败，请稍后再试')
  }
  return next
}

/** 发起或复用正在进行的访客令牌申请；并发调用共享同一个 Promise */
function requestNewSession(): Promise<GuestSession> {
  if (inflight) return inflight
  session = null
  removeStorage(STORAGE_KEYS.guestSession)
  inflight = createGuestSession()
    .then((next) => {
      session = next
      writeStorage(STORAGE_KEYS.guestSession, next)
      return next
    })
    .finally(() => {
      inflight = null
    })
  return inflight
}

function getGuestToken(): Promise<string> {
  if (isUsable(session)) return Promise.resolve(session.token)
  if (inflight) return inflight.then((next) => next.token)
  return requestNewSession().then((next) => next.token)
}

/** 401 时刷新：如果其他请求已经换成新令牌则直接复用，否则申请新令牌（并发共享） */
function refreshGuestToken(staleToken: string): Promise<string> {
  if (session && session.token !== staleToken && isUsable(session)) {
    return Promise.resolve(session.token)
  }
  if (inflight) return inflight.then((next) => next.token)
  return requestNewSession().then((next) => next.token)
}

/**
 * 访客身份服务：
 * - 懒创建：仅订单接口需要时调用 POST /api/v1/auth/guest
 * - 持久化：令牌与到期时间保存在独立 localStorage 键
 * - 并发申请合并为一次请求；过期前主动刷新；401 时刷新并重试一次
 */
export const authService = {
  async getToken(): Promise<string> {
    return getGuestToken()
  },

  /** 需要顾客令牌的请求（订单相关接口），遇到 401 自动刷新令牌并重试一次 */
  async authorizedRequest<T>(path: string, options: Omit<RequestOptions, 'token'> = {}): Promise<T> {
    const token = await getGuestToken()
    try {
      return await httpRequest<T>(path, { ...options, token })
    } catch (error) {
      if (!isServiceError(error) || error.code !== 'UNAUTHORIZED') throw error
      const freshToken = await refreshGuestToken(token)
      return httpRequest<T>(path, { ...options, token: freshToken })
    }
  },

  /** 仅用于调试/测试；重置入口不会调用此方法 */
  clearSession(): void {
    session = null
    removeStorage(STORAGE_KEYS.guestSession)
  },

  getCachedCustomerId(): string | null {
    return isUsable(session) ? session.customerId : null
  },
}
