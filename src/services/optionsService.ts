import type { CheckoutOptions, DeliveryRegion } from '@/types'
import { ServiceError } from './errors'
import { httpRequest } from './http'

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isValidRegion(value: unknown): value is DeliveryRegion {
  if (!isRecord(value)) return false
  return (
    typeof value.id === 'string' &&
    typeof value.name === 'string' &&
    typeof value.shortName === 'string' &&
    typeof value.description === 'string' &&
    typeof value.feeCents === 'number' &&
    typeof value.sortOrder === 'number'
  )
}

function assertCheckoutOptions(payload: unknown): CheckoutOptions {
  if (!isRecord(payload)) {
    throw new ServiceError('UNKNOWN', '结算配置数据格式异常，请稍后再试')
  }
  const store = payload.store
  if (store !== null && !isRecord(store)) {
    throw new ServiceError('UNKNOWN', '结算配置缺少门店字段，请稍后再试')
  }
  if (!Array.isArray(payload.deliveryRegions) || !payload.deliveryRegions.every(isValidRegion)) {
    throw new ServiceError('UNKNOWN', '结算配置的配送片区格式异常，请稍后再试')
  }
  const express = payload.express
  if (
    !isRecord(express) ||
    typeof express.shippingFeeCents !== 'number' ||
    typeof express.shippingLabel !== 'string' ||
    typeof express.shipNote !== 'string' ||
    !Array.isArray(express.provinces) ||
    !express.provinces.every((item) => typeof item === 'string')
  ) {
    throw new ServiceError('UNKNOWN', '结算配置的寄送信息格式异常，请稍后再试')
  }
  const booking = payload.booking
  if (
    !isRecord(booking) ||
    typeof booking.windowDays !== 'number' ||
    typeof booking.reservationMinutes !== 'number' ||
    typeof booking.timezone !== 'string'
  ) {
    throw new ServiceError('UNKNOWN', '结算配置的预约信息格式异常，请稍后再试')
  }
  const cancellation = payload.cancellation
  if (
    !isRecord(cancellation) ||
    typeof cancellation.short !== 'string' ||
    typeof cancellation.full !== 'string'
  ) {
    throw new ServiceError('UNKNOWN', '结算配置的取消说明格式异常，请稍后再试')
  }
  if (
    !Array.isArray(payload.promotions) ||
    !payload.promotions.every(
      (item) =>
        isRecord(item) &&
        typeof item.channel === 'string' &&
        typeof item.label === 'string' &&
        typeof item.thresholdCents === 'number' &&
        typeof item.discountCents === 'number',
    )
  ) {
    throw new ServiceError('UNKNOWN', '结算配置的优惠信息格式异常，请稍后再试')
  }
  return payload as unknown as CheckoutOptions
}

/**
 * 公共结算配置服务：GET /api/v1/checkout/options（无需顾客令牌）。
 * 门店、配送片区、寄送省份/运费、满减、预约窗口、预占时长与取消说明均以此为准。
 */
export const optionsService = {
  async getCheckoutOptions(): Promise<CheckoutOptions> {
    const payload = await httpRequest<unknown>('/checkout/options')
    return assertCheckoutOptions(payload)
  },
}
