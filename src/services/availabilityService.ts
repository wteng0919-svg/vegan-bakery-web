import { FULFILLMENTS } from '@/config/commerce'
import type { AvailabilitySlot, SlotQuery } from '@/types'
import { ServiceError } from './errors'
import { httpRequest } from './http'

/**
 * 产能 / 时段服务：读取后端真实可预约时段、容量与余量。
 * 前端不再生成或模拟任何名额。
 */
export const availabilityService = {
  async getSlots(params: SlotQuery): Promise<AvailabilitySlot[]> {
    if (!params || !Array.isArray(params.skuIds) || !params.fulfillment) {
      throw new ServiceError('VALIDATION_ERROR', '时段查询参数不完整')
    }
    if (!FULFILLMENTS[params.fulfillment]) {
      throw new ServiceError('VALIDATION_ERROR', '未知的履约方式')
    }
    if (params.from && params.to && params.from > params.to) {
      throw new ServiceError('VALIDATION_ERROR', '日期区间无效')
    }
    const slots = await httpRequest<AvailabilitySlot[]>('/availability/slots', {
      query: {
        fulfillment: params.fulfillment,
        skuIds: params.skuIds,
        from: params.from,
        to: params.to,
        regionId: params.regionId,
      },
    })
    if (!Array.isArray(slots)) {
      throw new ServiceError('UNKNOWN', '时段数据格式异常，请稍后再试')
    }
    return slots
  },
}
