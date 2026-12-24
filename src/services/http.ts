import {
  ServiceError,
  isServiceErrorCode,
  type ServiceErrorCode,
} from './errors'

const DEFAULT_BASE_URL = '/api/v1'

function resolveBaseUrl(): string {
  const configured = import.meta.env.VITE_API_BASE_URL
  const base = typeof configured === 'string' && configured.trim() ? configured.trim() : DEFAULT_BASE_URL
  return base.replace(/\/+$/, '')
}

export const API_BASE_URL = resolveBaseUrl()

export type HttpMethod = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

export type QueryValue = string | number | boolean | null | undefined
export type QueryParams = Record<string, QueryValue | QueryValue[]>

export interface RequestOptions {
  method?: HttpMethod
  body?: unknown
  token?: string
  query?: QueryParams
  headers?: Record<string, string>
}

function buildUrl(path: string, query?: QueryParams): string {
  const normalizedPath = path.startsWith('/') ? path : `/${path}`
  let url = `${API_BASE_URL}${normalizedPath}`
  if (!query) return url
  const search = new URLSearchParams()
  for (const [key, raw] of Object.entries(query)) {
    if (raw === undefined || raw === null) continue
    if (Array.isArray(raw)) {
      raw.forEach((item) => {
        if (item !== undefined && item !== null) search.append(key, String(item))
      })
    } else {
      search.append(key, String(raw))
    }
  }
  const queryString = search.toString()
  if (queryString) url += `${url.includes('?') ? '&' : '?'}${queryString}`
  return url
}

interface BackendErrorPayload {
  code: string
  message: string
  field?: string | null
  details?: Record<string, unknown> | null
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function asBackendError(payload: unknown): BackendErrorPayload | null {
  if (!isRecord(payload)) return null
  if (typeof payload.code !== 'string' || typeof payload.message !== 'string') return null
  return {
    code: payload.code,
    message: payload.message,
    field: typeof payload.field === 'string' ? payload.field : null,
    details: isRecord(payload.details) ? payload.details : null,
  }
}

function fallbackCodeForStatus(status: number): ServiceErrorCode {
  if (status === 401) return 'UNAUTHORIZED'
  if (status === 403) return 'FORBIDDEN'
  if (status === 404) return 'NOT_FOUND'
  if (status === 405) return 'METHOD_NOT_ALLOWED'
  if (status === 409) return 'CONFLICT'
  if (status === 422) return 'VALIDATION_ERROR'
  if (status >= 500) return 'INTERNAL_ERROR'
  return 'UNKNOWN'
}

function fallbackMessageForStatus(status: number): string {
  if (status === 401) return '登录状态无效或已过期，请重试'
  if (status === 403) return '没有权限执行该操作'
  if (status === 404) return '请求的内容不存在'
  if (status === 409) return '当前状态与操作冲突，请刷新后重试'
  if (status === 422) return '请求参数校验失败，请检查填写内容'
  if (status >= 500) return '服务暂时不可用，请稍后再试'
  return `请求失败（HTTP ${status}）`
}

function extractFastApiDetail(payload: unknown): { message?: string; field?: string } {
  if (!isRecord(payload) || !('detail' in payload)) return {}
  const detail = payload.detail
  if (typeof detail === 'string') return { message: detail }
  if (Array.isArray(detail) && detail.length > 0 && isRecord(detail[0])) {
    const first = detail[0]
    const loc = Array.isArray(first.loc) ? first.loc.map(String) : []
    const field = [...loc].reverse().find((part) => !/^\d+$/.test(part) && !['body', 'query', 'path', 'header'].includes(part))
    return {
      message: typeof first.msg === 'string' ? first.msg : undefined,
      field,
    }
  }
  return {}
}

/** 把后端错误结构或 HTTP 异常映射为统一的 ServiceError */
export function toServiceError(status: number, payload: unknown): ServiceError {
  const backendError = asBackendError(payload)
  if (backendError) {
    const code: ServiceErrorCode = isServiceErrorCode(backendError.code)
      ? backendError.code
      : fallbackCodeForStatus(status)
    return new ServiceError(code, backendError.message || fallbackMessageForStatus(status), {
      field: backendError.field ?? undefined,
      details: backendError.details ?? undefined,
      httpStatus: status,
    })
  }

  const detail = extractFastApiDetail(payload)
  return new ServiceError(
    fallbackCodeForStatus(status),
    detail.message || fallbackMessageForStatus(status),
    { field: detail.field, httpStatus: status },
  )
}

/**
 * 统一 JSON HTTP 请求：
 * - 使用 VITE_API_BASE_URL（默认 /api/v1）
 * - 自动解析后端 { code, message, field, details } 错误并抛出 ServiceError
 * - 网络错误统一为 NETWORK_ERROR
 */
export async function httpRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, query, headers } = options
  const requestHeaders: Record<string, string> = {
    Accept: 'application/json',
    ...headers,
  }
  if (token) requestHeaders.Authorization = `Bearer ${token}`
  let serializedBody: string | undefined
  if (body !== undefined) {
    requestHeaders['Content-Type'] = 'application/json'
    serializedBody = JSON.stringify(body)
  }

  let response: Response
  try {
    response = await fetch(buildUrl(path, query), {
      method,
      headers: requestHeaders,
      body: serializedBody,
    })
  } catch (error) {
    const detail = error instanceof Error ? error.message : ''
    throw new ServiceError(
      'NETWORK_ERROR',
      detail ? `无法连接服务：${detail}` : '无法连接服务，请检查网络后重试',
    )
  }

  let text = ''
  try {
    text = await response.text()
  } catch {
    text = ''
  }

  let payload: unknown = null
  if (text) {
    try {
      payload = JSON.parse(text) as unknown
    } catch {
      payload = null
    }
  }

  if (!response.ok) {
    throw toServiceError(response.status, payload)
  }

  if (!text) return undefined as T
  if (payload === null) {
    throw new ServiceError('UNKNOWN', '服务返回了无法解析的数据，请稍后再试', {
      httpStatus: response.status,
    })
  }
  return payload as T
}
