import { FULFILLMENTS } from '@/config/commerce'
import type { AvailabilitySlot, SlotQuery } from '@/types'
import { ServiceError } from './errors'
import { DELAYS, wait } from './simulate'
import { generateSlotsSync } from './slotsEngine'

/**
 * 产能 / 时段服务（前端模拟，不锁定真实名额）。
 * 返回未来区间内每一天的时段、容量、剩余名额与不可选原因。
 */
export const availabilityService = {
  async getSlots(params: SlotQuery): Promise<AvailabilitySlot[]> {
    await wait(DELAYS.slots)
    if (!params || !Array.isArray(params.skuIds) || !params.fulfillment) {
      throw new ServiceError('VALIDATION_ERROR', '时段查询参数不完整')
    }
    if (!FULFILLMENTS[params.fulfillment]) {
      throw new ServiceError('VALIDATION_ERROR', '未知的履约方式')
    }
    if (params.from && params.to && params.from > params.to) {
      throw new ServiceError('VALIDATION_ERROR', '日期区间无效')
    }
    return generateSlotsSync(
      {
        ...params,
        skuIds: [...params.skuIds],
        // 页面不传区间时，默认展示含今天在内的未来 N 天
        from: params.from,
        to: params.to,
      },
      new Date(),
    )
  },
}
