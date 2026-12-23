import { CAPACITY_RULES, getDeliveryRegion } from '@/config/commerce'
import { findSkuByIdInMock } from '@/data/mock/products'
import type { AvailabilitySlot, SlotQuery, SlotStatus } from '@/types'
import {
  addDaysKey,
  combineDateAndTime,
  diffDaysKey,
  isValidDateKey,
  todayKey,
  weekdayIndex,
} from '@/utils/date'

/** 稳定字符串哈希（FNV-1a），保证同一日期 / 时段 / 片区结果可复现 */
function hashString(input: string): number {
  let hash = 2166136261
  for (let i = 0; i < input.length; i += 1) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 16777619)
  }
  return hash >>> 0
}

export function resolveLeadDays(skuIds: string[]): number {
  let lead = 0
  for (const skuId of skuIds) {
    const lookup = findSkuByIdInMock(skuId)
    if (lookup) lead = Math.max(lead, lookup.product.leadTimeDays)
  }
  return lead
}

/**
 * 纯函数：生成从 from 到 to（含）的时段名额。
 * - 日期早于「今天 + 最大预订提前量」→ closed（需提前 N 天预订）
 * - 西安通道周一店休；全国通道周末不发货
 * - 今天已经过去的时段 → expired；从今天算起已过去 → expired
 * - 其余时段根据确定性哈希产生余量或 full（已约满）
 * 以上全部是前端 mock 规则，不代表真实锁定产能。
 */
export function generateSlotsSync(query: SlotQuery, now: Date = new Date()): AvailabilitySlot[] {
  const { fulfillment, regionId } = query
  const today = todayKey(now)
  const from = isValidDateKey(query.from) ? query.from : today
  let to = isValidDateKey(query.to) ? query.to : addDaysKey(from, CAPACITY_RULES.windowDays - 1)
  if (diffDaysKey(from, to) < 0) to = from
  // 防止异常参数生成过长区间
  if (diffDaysKey(from, to) > 30) to = addDaysKey(from, 30)

  const leadDays = resolveLeadDays(query.skuIds)
  const earliestOrderDate = addDaysKey(today, leadDays)
  const times = CAPACITY_RULES.slotTimes[fulfillment] ?? []
  const baseCapacity = CAPACITY_RULES.baseCapacity[fulfillment] ?? 1
  const region = fulfillment === 'local_delivery' ? getDeliveryRegion(regionId) : undefined
  const reduction = fulfillment === 'local_delivery' ? (region?.capacityReduction ?? 0) : 0
  const capacity = Math.max(1, baseCapacity - reduction)

  const slots: AvailabilitySlot[] = []
  const totalDays = diffDaysKey(from, to)

  for (let dayIndex = 0; dayIndex <= totalDays; dayIndex += 1) {
    const date = addDaysKey(from, dayIndex)
    const weekday = weekdayIndex(date)

    for (const time of times) {
      const start = time.start
      const end = time.end
      const id = `${date}_${start ? start.replace(':', '') : 'ship'}`
      const isPastDate = diffDaysKey(today, date) < 0
      const isBeforeLead = diffDaysKey(date, earliestOrderDate) > 0
      const isLocalClosed =
        fulfillment !== 'express' && weekday === CAPACITY_RULES.storeClosedWeekday
      const isExpressClosed =
        fulfillment === 'express' && CAPACITY_RULES.expressClosedWeekdays.includes(weekday)

      let pastSlot = false
      if (date === today && start && end) {
        pastSlot = combineDateAndTime(date, end).getTime() <= now.getTime()
      }

      let status: SlotStatus = 'open'
      let reason: string | undefined
      let remaining = 0

      if (isPastDate || pastSlot) {
        status = 'expired'
        reason = '时段已过期'
      } else if (isBeforeLead) {
        status = 'closed'
        reason = leadDays > 0 ? `需提前 ${leadDays} 天预订` : '暂未开放预订'
      } else if (isLocalClosed) {
        status = 'closed'
        reason = '周一店休（演示）'
      } else if (isExpressClosed) {
        status = 'closed'
        reason = '周末不发货（演示）'
      } else {
        const seed = hashString(`${date}|${fulfillment}|${start || 'ship'}|${region?.id ?? ''}|${capacity}`)
        if (seed % CAPACITY_RULES.fullEvery === 0) {
          status = 'full'
          reason = '已约满'
          remaining = 0
        } else {
          status = 'open'
          remaining = 1 + (Math.floor(seed / CAPACITY_RULES.fullEvery) % capacity)
        }
      }

      slots.push({
        id,
        date,
        start,
        end,
        label: fulfillment === 'express' ? '全天发货' : `${start}–${end}`,
        capacity,
        remaining,
        status,
        reason,
      })
    }
  }

  return slots
}
