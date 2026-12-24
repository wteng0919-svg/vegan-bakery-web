/**
 * 与后端统一错误结构对齐：{ "code", "message", "field", "details" }
 * 额外补充前端传输层错误码 NETWORK_ERROR，不会被当作业务错误码返回。
 */
export const SERVICE_ERROR_CODES = [
  'NOT_FOUND',
  'VALIDATION_ERROR',
  'CART_EMPTY',
  'FULFILLMENT_INVALID',
  'ITEM_UNAVAILABLE',
  'ITEM_CHANNEL_MISMATCH',
  'ITEM_FULFILLMENT_MISMATCH',
  'QUANTITY_LIMIT',
  'CUSTOMIZATION_INVALID',
  'REGION_REQUIRED',
  'REGION_INVALID',
  'SLOT_REQUIRED',
  'SLOT_INVALID',
  'SLOT_UNAVAILABLE',
  'ORDER_CANCELLED',
  'CANNOT_CANCEL',
  'ALREADY_PAID',
  'UNAUTHORIZED',
  'FORBIDDEN',
  'INVALID_TRANSITION',
  'CONFLICT',
  'METHOD_NOT_ALLOWED',
  'INTERNAL_ERROR',
  'NETWORK_ERROR',
  'UNKNOWN',
] as const

export type ServiceErrorCode = (typeof SERVICE_ERROR_CODES)[number]

const KNOWN_CODES = new Set<string>(SERVICE_ERROR_CODES)

export function isServiceErrorCode(value: unknown): value is ServiceErrorCode {
  return typeof value === 'string' && KNOWN_CODES.has(value)
}

/** 后端统一错误结构映射后的错误类型；field 用于把错误落到对应表单项 */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode
  readonly field?: string
  readonly details?: Record<string, unknown>
  readonly httpStatus?: number

  constructor(
    code: ServiceErrorCode,
    message: string,
    options?: { field?: string; details?: Record<string, unknown>; httpStatus?: number },
  ) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
    this.field = options?.field
    this.details = options?.details
    this.httpStatus = options?.httpStatus
  }
}

export function isServiceError(error: unknown): error is ServiceError {
  return error instanceof ServiceError
}

export function getErrorMessage(error: unknown, fallback = '操作没有成功，请稍后再试'): string {
  if (isServiceError(error)) return error.message
  if (error instanceof Error && error.message) return error.message
  return fallback
}
