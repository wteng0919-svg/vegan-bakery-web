export type ServiceErrorCode =
  | 'NOT_FOUND'
  | 'VALIDATION_ERROR'
  | 'CART_EMPTY'
  | 'FULFILLMENT_INVALID'
  | 'ITEM_UNAVAILABLE'
  | 'ITEM_CHANNEL_MISMATCH'
  | 'ITEM_FULFILLMENT_MISMATCH'
  | 'QUANTITY_LIMIT'
  | 'CUSTOMIZATION_INVALID'
  | 'REGION_REQUIRED'
  | 'REGION_INVALID'
  | 'SLOT_REQUIRED'
  | 'SLOT_INVALID'
  | 'SLOT_UNAVAILABLE'
  | 'ORDER_CANCELLED'
  | 'CANNOT_CANCEL'
  | 'ALREADY_PAID'
  | 'UNKNOWN'

/** 模拟后端的统一错误结构：field 用于把错误落到对应表单项 */
export class ServiceError extends Error {
  readonly code: ServiceErrorCode
  readonly field?: string
  readonly details?: Record<string, unknown>

  constructor(
    code: ServiceErrorCode,
    message: string,
    options?: { field?: string; details?: Record<string, unknown> },
  ) {
    super(message)
    this.name = 'ServiceError'
    this.code = code
    this.field = options?.field
    this.details = options?.details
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
